import { useState, useEffect, useRef } from 'react'
import './App.css'

const api = (path, opts) => fetch('/api' + path, opts).then(r => r.json())

export default function App() {
  const [tab, setTab] = useState('send')

  // Data
  const [accounts, setAccounts] = useState([])
  const [templates, setTemplates] = useState([])
  const [savedFiles, setSavedFiles] = useState([])

  // Send form
  const [fromId, setFromId] = useState('')
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [tplId, setTplId] = useState('')
  const [pickedFiles, setPickedFiles] = useState(new Set())
  const newFilesRef = useRef()
  const [sendMsg, setSendMsg] = useState(null)
  const [sending, setSending] = useState(false)

  // Template form
  const [tplName, setTplName] = useState('')
  const [tplSubject, setTplSubject] = useState('')
  const [tplBody, setTplBody] = useState('')
  const [tplMsg, setTplMsg] = useState(null)

  // Account form
  const [accName, setAccName] = useState('')
  const [accUser, setAccUser] = useState('')
  const [accPass, setAccPass] = useState('')
  const [accHost, setAccHost] = useState('')
  const [accPort, setAccPort] = useState('587')
  const [accSecure, setAccSecure] = useState('false')
  const [accMsg, setAccMsg] = useState(null)

  // File upload
  const fileUploadRef = useRef()
  const [fileMsg, setFileMsg] = useState(null)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    const [accs, tpls, files] = await Promise.all([
      api('/accounts'),
      api('/templates'),
      api('/saved-files'),
    ])
    setAccounts(accs)
    setTemplates(tpls)
    setSavedFiles(files)
    if (accs.length) setFromId(id => id || accs[0].id)
  }

  function applyTemplate(id) {
    setTplId(id)
    const t = templates.find(t => t.id === id)
    if (!t) return
    if (t.subject) setSubject(t.subject)
    setBody(t.body || '')
  }

  function toggleFile(name) {
    setPickedFiles(prev => {
      const next = new Set(prev)
      next.has(name) ? next.delete(name) : next.add(name)
      return next
    })
  }

  function clearForm() {
    setTo('')
    setSubject('')
    setBody('')
    setTplId('')
    setPickedFiles(new Set())
    setSendMsg(null)
    if (newFilesRef.current) newFilesRef.current.value = ''
    if (accounts.length) setFromId(accounts[0].id)
  }

  async function sendEmail(e) {
    e.preventDefault()
    setSending(true)
    setSendMsg(null)
    const form = new FormData()
    form.append('accountId', fromId)
    form.append('to', to)
    form.append('subject', subject)
    form.append('body', body)
    pickedFiles.forEach(f => form.append('savedFiles', f))
    for (const f of newFilesRef.current?.files ?? []) form.append('newFiles', f)
    try {
      const res = await fetch('/api/send', { method: 'POST', body: form })
      const data = await res.json()
      if (res.ok) {
        setSendMsg({ ok: true, text: `Sent to ${data.sent} recipient(s).` })
        if (newFilesRef.current) newFilesRef.current.value = ''
        setPickedFiles(new Set())
      } else {
        setSendMsg({ ok: false, text: data.error })
      }
    } catch (err) {
      setSendMsg({ ok: false, text: err.message })
    }
    setSending(false)
  }

  async function saveTemplate() {
    if (!tplName.trim() || !tplBody.trim()) return
    await api('/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: tplName, subject: tplSubject, body: tplBody }),
    })
    setTplName(''); setTplSubject(''); setTplBody('')
    setTplMsg({ ok: true, text: 'Template saved.' })
    setTemplates(await api('/templates'))
  }

  async function deleteTemplate(id) {
    if (!confirm('Delete this template?')) return
    await api('/templates/' + id, { method: 'DELETE' })
    const tpls = await api('/templates')
    setTemplates(tpls)
    if (tplId === id) setTplId('')
  }

  async function uploadSavedFiles() {
    const files = fileUploadRef.current?.files
    if (!files?.length) return
    for (const f of files) {
      const fd = new FormData()
      fd.append('file', f)
      await fetch('/api/saved-files', { method: 'POST', body: fd })
    }
    if (fileUploadRef.current) fileUploadRef.current.value = ''
    setFileMsg({ ok: true, text: 'Uploaded.' })
    setSavedFiles(await api('/saved-files'))
  }

  async function deleteSavedFile(name) {
    if (!confirm(`Delete "${name}"?`)) return
    await api('/saved-files/' + encodeURIComponent(name), { method: 'DELETE' })
    setPickedFiles(prev => { const n = new Set(prev); n.delete(name); return n })
    setSavedFiles(await api('/saved-files'))
  }

  async function saveAccount() {
    if (!accUser.trim() || !accPass || !accHost.trim()) return
    await api('/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: accName, user: accUser, password: accPass, host: accHost, port: accPort, secure: accSecure }),
    })
    setAccName(''); setAccUser(''); setAccPass(''); setAccHost(''); setAccPort('587'); setAccSecure('false')
    setAccMsg({ ok: true, text: 'Account saved.' })
    const accs = await api('/accounts')
    setAccounts(accs)
    if (!fromId && accs.length) setFromId(accs[0].id)
  }

  async function deleteAccount(id) {
    if (!confirm('Delete this account?')) return
    await api('/accounts/' + id, { method: 'DELETE' })
    const accs = await api('/accounts')
    setAccounts(accs)
    if (fromId === id) setFromId(accs[0]?.id || '')
  }

  const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB'

  const TABS = ['send', 'templates', 'files', 'accounts']

  return (
    <div className="app mt-10">
      <h2>Email Sender</h2>

      <nav>
        {TABS.map(t => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      {/* ── SEND ── */}
      {tab === 'send' && (
        <form onSubmit={sendEmail}>
          <label>From</label>
          <select value={fromId} onChange={e => setFromId(e.target.value)} required>
            {accounts.length === 0
              ? <option value="">— add an account first —</option>
              : accounts.map(a => (
                  <option key={a.id} value={a.id}>{a.name ? `${a.name} <${a.user}>` : a.user}</option>
                ))
            }
          </select>

          <label>To <span className="hint">(comma, semicolon, or newline separated)</span></label>
          <textarea
            value={to}
            onChange={e => setTo(e.target.value)}
            rows={3}
            placeholder="alice@example.com, bob@example.com"
            required
          />

          <label>Subject</label>
          <input type="text" value={subject} onChange={e => setSubject(e.target.value)} required />

          <label>Load Template</label>
          <select value={tplId} onChange={e => applyTemplate(e.target.value)}>
            <option value="">— select a template —</option>
            {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>

          <label>Body</label>
          <textarea value={body} onChange={e => setBody(e.target.value)} rows={10} required />

          <label>Saved Attachments <span className="hint">(click to attach/detach)</span></label>
          <div className="chips">
            {savedFiles.length === 0
              ? <span className="muted">No saved files — add some in the Files tab.</span>
              : savedFiles.map(f => (
                  <button
                    type="button"
                    key={f.name}
                    className={'chip' + (pickedFiles.has(f.name) ? ' on' : '')}
                    onClick={() => toggleFile(f.name)}
                  >
                    {f.name} <span className="chip-size">({fmtSize(f.size)})</span>
                  </button>
                ))
            }
          </div>

          <label>Upload New Attachment</label>
          <input type="file" ref={newFilesRef} multiple />

          <div className="actions">
            <button type="submit" disabled={sending || !accounts.length}>
              {sending ? 'Sending…' : 'Send Email'}
            </button>
            <button type="button" onClick={clearForm} disabled={sending}>
              Clear
            </button>
          </div>

          {sendMsg && <p className={sendMsg.ok ? 'msg ok' : 'msg err'}>{sendMsg.text}</p>}
        </form>
      )}

      {/* ── TEMPLATES ── */}
      {tab === 'templates' && (
        <div>
          <h3>Saved Templates</h3>
          <table>
            <thead>
              <tr><th>Name</th><th>Subject</th><th></th></tr>
            </thead>
            <tbody>
              {templates.length === 0
                ? <tr><td colSpan={3} className="muted">No templates saved yet.</td></tr>
                : templates.map(t => (
                    <tr key={t.id}>
                      <td>{t.name}</td>
                      <td>{t.subject || <span className="muted">—</span>}</td>
                      <td className="row-actions">
                        <button onClick={() => { applyTemplate(t.id); setTab('send') }}>Use</button>
                        <button onClick={() => deleteTemplate(t.id)}>Delete</button>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>

          <hr />
          <h3>Add Template</h3>
          <label>Name</label>
          <input type="text" value={tplName} onChange={e => setTplName(e.target.value)} placeholder="e.g. Job Application" />
          <label>Subject <span className="hint">(optional — will pre-fill the subject field)</span></label>
          <input type="text" value={tplSubject} onChange={e => setTplSubject(e.target.value)} />
          <label>Body</label>
          <textarea value={tplBody} onChange={e => setTplBody(e.target.value)} rows={10} />
          <div className="actions">
            <button type="button" onClick={saveTemplate}>Save Template</button>
          </div>
          {tplMsg && <p className={tplMsg.ok ? 'msg ok' : 'msg err'}>{tplMsg.text}</p>}
        </div>
      )}

      {/* ── FILES ── */}
      {tab === 'files' && (
        <div>
          <h3>Saved Files</h3>
          <p className="hint">Files stored here can be quickly attached when sending email.</p>
          <table>
            <thead>
              <tr><th>Filename</th><th>Size</th><th></th></tr>
            </thead>
            <tbody>
              {savedFiles.length === 0
                ? <tr><td colSpan={3} className="muted">No saved files yet.</td></tr>
                : savedFiles.map(f => (
                    <tr key={f.name}>
                      <td>{f.name}</td>
                      <td>{fmtSize(f.size)}</td>
                      <td className="row-actions">
                        <button onClick={() => deleteSavedFile(f.name)}>Delete</button>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>

          <hr />
          <h3>Upload Files</h3>
          <input type="file" ref={fileUploadRef} multiple />
          <div className="actions">
            <button type="button" onClick={uploadSavedFiles}>Upload</button>
          </div>
          {fileMsg && <p className={fileMsg.ok ? 'msg ok' : 'msg err'}>{fileMsg.text}</p>}
        </div>
      )}

      {/* ── ACCOUNTS ── */}
      {tab === 'accounts' && (
        <div>
          <h3>Email Accounts</h3>
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>SMTP Host</th><th>Port</th><th></th></tr>
            </thead>
            <tbody>
              {accounts.length === 0
                ? <tr><td colSpan={5} className="muted">No accounts configured yet.</td></tr>
                : accounts.map(a => (
                    <tr key={a.id}>
                      <td>{a.name || <span className="muted">—</span>}</td>
                      <td>{a.user}</td>
                      <td>{a.host}</td>
                      <td>{a.port}</td>
                      <td className="row-actions">
                        <button onClick={() => deleteAccount(a.id)}>Delete</button>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>

          <hr />
          <h3>Add Account</h3>
          <label>Display Name <span className="hint">(optional)</span></label>
          <input type="text" value={accName} onChange={e => setAccName(e.target.value)} placeholder="My Gmail" />
          <label>Email Address</label>
          <input type="email" value={accUser} onChange={e => setAccUser(e.target.value)} placeholder="you@gmail.com" />
          <label>Password / App Password</label>
          <input type="password" value={accPass} onChange={e => setAccPass(e.target.value)} />
          <label>SMTP Host</label>
          <input type="text" value={accHost} onChange={e => setAccHost(e.target.value)} placeholder="smtp.gmail.com" />
          <label>SMTP Port</label>
          <input type="number" value={accPort} onChange={e => setAccPort(e.target.value)} />
          <label>Connection Security</label>
          <select value={accSecure} onChange={e => setAccSecure(e.target.value)}>
            <option value="false">STARTTLS — port 587 (recommended)</option>
            <option value="true">SSL/TLS — port 465</option>
          </select>

          <p className="hint">
            For Gmail, use an <strong>App Password</strong> (not your login password). Enable 2FA first, then
            generate one at Google Account → Security → App passwords.
          </p>

          <div className="actions">
            <button type="button" onClick={saveAccount}>Save Account</button>
          </div>
          {accMsg && <p className={accMsg.ok ? 'msg ok' : 'msg err'}>{accMsg.text}</p>}
        </div>
      )}
    </div>
  )
}
