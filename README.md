# Email Sender

A self-hosted web app for sending emails via SMTP. Manage multiple email accounts, save reusable templates, store attachment files, and send to multiple recipients — all from a clean browser UI.

Built with **React + Vite** (frontend) and **Express + Nodemailer** (backend).

---

## Features

- **Multiple SMTP accounts** — add any email account (Gmail, Outlook, custom SMTP)
- **Email templates** — save and reuse message drafts with pre-filled subjects
- **Saved attachments** — upload files once and attach them to any email with one click
- **Bulk recipients** — paste a comma, semicolon, or newline-separated list of addresses
- **Secure password storage** — passwords are stored in a local `.env` file, never exposed to the browser

---

## Screenshots

> Send Tab — compose and send emails

> Accounts Tab — manage your SMTP accounts

> Templates Tab — save reusable email drafts

> Files Tab — manage saved attachments

---

## Requirements

- [Node.js](https://nodejs.org/) v18 or higher
- An SMTP-enabled email account (Gmail App Password recommended)

---

## Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/email-sender.git
cd email-sender

# 2. Install dependencies
npm install

# 3. Start the app
npm start
```

Then open your browser at **http://localhost:5173**

The app runs two processes at once:
- `http://localhost:5173` — React frontend (Vite dev server)
- `http://localhost:3001` — Express API server

---

## Gmail Setup (Recommended)

Gmail requires an **App Password** instead of your regular login password.

1. Go to your [Google Account](https://myaccount.google.com/)
2. Navigate to **Security → 2-Step Verification** and enable it
3. Go to **Security → App passwords**
4. Select app: **Mail**, device: **Other** → name it anything (e.g. `Email Sender`)
5. Copy the 16-character password Google gives you

Use that App Password when adding your Gmail account in the app.

---

## Tutorial

### 1. Add an Email Account

1. Open the app at `http://localhost:5173`
2. Click the **Accounts** tab
3. Fill in the form:
   - **Display Name** — optional label (e.g. `My Gmail`)
   - **Email Address** — your full email (e.g. `you@gmail.com`)
   - **Password / App Password** — your SMTP password (see Gmail Setup above)
   - **SMTP Host** — `smtp.gmail.com` for Gmail
   - **SMTP Port** — `587` (recommended) or `465`
   - **Connection Security** — `STARTTLS` for port 587, `SSL/TLS` for port 465
4. Click **Save Account**

Common SMTP settings:

| Provider | Host | Port | Security |
|----------|------|------|----------|
| Gmail | smtp.gmail.com | 587 | STARTTLS |
| Outlook / Hotmail | smtp-mail.outlook.com | 587 | STARTTLS |
| Yahoo | smtp.mail.yahoo.com | 587 | STARTTLS |
| Custom / cPanel | mail.yourdomain.com | 587 | STARTTLS |

---

### 2. Send an Email

1. Click the **Send** tab
2. Select your **From** account in the dropdown
3. Enter recipients in the **To** field — you can paste multiple separated by commas, semicolons, or new lines:
   ```
   alice@example.com, bob@example.com
   charlie@example.com
   ```
4. Type a **Subject**
5. Optionally pick a **Template** to pre-fill the body
6. Write your **Body** (plain text or HTML both work)
7. Optionally click any **Saved Attachments** chips to attach them
8. Optionally upload a **New Attachment** for one-time use
9. Click **Send Email**

---

### 3. Save a Template

Templates let you save a message body (and optional subject) to reuse later.

1. Click the **Templates** tab
2. Fill in:
   - **Name** — a label for the template (e.g. `Job Application`)
   - **Subject** *(optional)* — pre-fills the subject line when the template is loaded
   - **Body** — the message content
3. Click **Save Template**

To use a template when sending, select it from the **Load Template** dropdown in the Send tab.

---

### 4. Manage Saved Files

Saved files are stored on the server so you can attach them repeatedly without re-uploading each time.

1. Click the **Files** tab
2. Click **Choose Files** and select one or more files
3. Click **Upload**

When composing an email, click any file chip in the **Saved Attachments** section to attach it. Click again to detach.

To delete a saved file, go back to the **Files** tab and click **Delete** next to it.

---

## Project Structure

```
email-sender/
├── src/
│   ├── App.jsx          # Main React UI (all tabs and logic)
│   ├── App.css          # Styles
│   └── main.jsx         # React entry point
├── server.js            # Express API server
├── config/
│   ├── accounts.json    # Saved account metadata (no passwords)
│   └── templates.json   # Saved templates
├── uploads/
│   └── saved-files/     # Uploaded attachment files
├── .env                 # Account passwords (auto-managed, never commit this)
├── .env.example         # Template showing the .env format
├── package.json
└── vite.config.js
```

---

## How Passwords Are Stored

Passwords are **never** stored in `accounts.json` or sent back to the browser. When you save an account, the password is written to `.env` as:

```
ACCOUNT_<uuid>_PASS=yourpassword
```

The `.env` file is listed in `.gitignore` and will never be committed to version control.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run both the frontend and backend together |
| `npm run dev` | Run only the Vite frontend dev server |
| `npm run server` | Run only the Express API server |
| `npm run build` | Build the frontend for production |

---

## Tech Stack

- [React 19](https://react.dev/) — UI
- [Vite](https://vitejs.dev/) — frontend build tool
- [Express](https://expressjs.com/) — backend API
- [Nodemailer](https://nodemailer.com/) — SMTP email sending
- [Multer](https://github.com/expressjs/multer) — file upload handling
- [dotenv](https://github.com/motdotla/dotenv) — environment variable management

---

## License

MIT
