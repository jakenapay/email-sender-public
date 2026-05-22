import express from 'express'
import multer from 'multer'
import nodemailer from 'nodemailer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { randomUUID } from 'crypto'
import 'dotenv/config'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = 3001

const CONFIG_DIR = path.join(__dirname, 'config')
const SAVED_FILES_DIR = path.join(__dirname, 'uploads', 'saved-files')
const TEMP_DIR = path.join(__dirname, 'uploads', 'temp')
const ENV_FILE = path.join(__dirname, '.env')

for (const dir of [CONFIG_DIR, SAVED_FILES_DIR, TEMP_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

const ACCOUNTS_FILE = path.join(CONFIG_DIR, 'accounts.json')
const TEMPLATES_FILE = path.join(CONFIG_DIR, 'templates.json')

function readJSON(file, fallback = []) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return fallback }
}
function writeJSON(file, data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)) }

// Reads/writes individual keys in .env without clobbering other lines
function setEnvVar(key, value) {
  let content = ''
  try { content = fs.readFileSync(ENV_FILE, 'utf8') } catch {}
  const lines = content.split('\n').filter(Boolean)
  const idx = lines.findIndex(l => l.startsWith(key + '='))
  const entry = `${key}=${value}`
  if (idx !== -1) lines[idx] = entry
  else lines.push(entry)
  fs.writeFileSync(ENV_FILE, lines.join('\n') + '\n')
  process.env[key] = value
}

function removeEnvVar(key) {
  let content = ''
  try { content = fs.readFileSync(ENV_FILE, 'utf8') } catch {}
  const lines = content.split('\n').filter(l => l && !l.startsWith(key + '='))
  fs.writeFileSync(ENV_FILE, lines.join('\n') + (lines.length ? '\n' : ''))
  delete process.env[key]
}

function getPassword(accountId) {
  return process.env[`ACCOUNT_${accountId}_PASS`] || ''
}

app.use(express.json())

const savedStorage = multer.diskStorage({
  destination: SAVED_FILES_DIR,
  filename: (req, file, cb) => cb(null, file.originalname),
})
const tempStorage = multer.diskStorage({
  destination: TEMP_DIR,
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
})
const uploadSaved = multer({ storage: savedStorage })
const uploadTemp = multer({ storage: tempStorage })

// --- Accounts ---
// Passwords are stored in .env as ACCOUNT_<id>_PASS — never returned to the client
app.get('/api/accounts', (req, res) => {
  const accounts = readJSON(ACCOUNTS_FILE).map(({ password, ...rest }) => ({
    ...rest,
    hasPassword: !!getPassword(rest.id),
  }))
  res.json(accounts)
})

app.post('/api/accounts', (req, res) => {
  const { password, ...meta } = req.body
  const account = { id: randomUUID(), ...meta }
  const accounts = readJSON(ACCOUNTS_FILE)
  accounts.push(account)
  writeJSON(ACCOUNTS_FILE, accounts)
  if (password) setEnvVar(`ACCOUNT_${account.id}_PASS`, password)
  res.json({ ...account, hasPassword: !!password })
})

app.delete('/api/accounts/:id', (req, res) => {
  writeJSON(ACCOUNTS_FILE, readJSON(ACCOUNTS_FILE).filter(a => a.id !== req.params.id))
  removeEnvVar(`ACCOUNT_${req.params.id}_PASS`)
  res.json({ ok: true })
})

// --- Templates ---
app.get('/api/templates', (req, res) => res.json(readJSON(TEMPLATES_FILE)))

app.post('/api/templates', (req, res) => {
  const templates = readJSON(TEMPLATES_FILE)
  const template = { id: randomUUID(), createdAt: new Date().toISOString(), ...req.body }
  templates.push(template)
  writeJSON(TEMPLATES_FILE, templates)
  res.json(template)
})

app.delete('/api/templates/:id', (req, res) => {
  writeJSON(TEMPLATES_FILE, readJSON(TEMPLATES_FILE).filter(t => t.id !== req.params.id))
  res.json({ ok: true })
})

// --- Saved Files ---
app.get('/api/saved-files', (req, res) => {
  const files = fs.readdirSync(SAVED_FILES_DIR).map(name => ({
    name,
    size: fs.statSync(path.join(SAVED_FILES_DIR, name)).size,
  }))
  res.json(files)
})

app.post('/api/saved-files', uploadSaved.single('file'), (req, res) => {
  res.json({ name: req.file.originalname, size: req.file.size })
})

app.delete('/api/saved-files/:filename', (req, res) => {
  const filePath = path.join(SAVED_FILES_DIR, req.params.filename)
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
  res.json({ ok: true })
})

// --- Send ---
app.post('/api/send', uploadTemp.array('newFiles', 20), async (req, res) => {
  try {
    const { accountId, to, subject, body } = req.body
    const savedFiles = req.body.savedFiles
      ? [].concat(req.body.savedFiles)
      : []

    const account = readJSON(ACCOUNTS_FILE).find(a => a.id === accountId)
    if (!account) return res.status(400).json({ error: 'Account not found.' })

    const password = getPassword(accountId)
    if (!password) return res.status(400).json({ error: 'No password set for this account.' })

    const transporter = nodemailer.createTransport({
      host: account.host,
      port: parseInt(account.port, 10),
      secure: account.secure === 'true' || account.secure === true,
      auth: { user: account.user, pass: password },
    })

    const attachments = []

    for (const name of savedFiles) {
      const filePath = path.join(SAVED_FILES_DIR, name)
      if (fs.existsSync(filePath)) attachments.push({ filename: name, path: filePath })
    }
    for (const file of req.files ?? []) {
      attachments.push({ filename: file.originalname, path: file.path })
    }

    const recipients = to.split(/[,;\n]+/).map(e => e.trim()).filter(Boolean)
    // Convert plain text body to HTML preserving line breaks
    const isHtml = /<[a-z][\s\S]*>/i.test(body)
    const htmlBody = isHtml ? body : body.replace(/\n/g, '<br>')

    await transporter.sendMail({
      from: `${account.name || account.user} <${account.user}>`,
      to: recipients.join(', '),
      subject,
      html: htmlBody,
      attachments,
    })

    for (const file of req.files ?? []) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path)
    }

    res.json({ ok: true, sent: recipients.length })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.listen(PORT, () => console.log(`API server running on http://localhost:${PORT}`))
