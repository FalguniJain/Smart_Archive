# Smart Archive — Intelligent Document Management

A full-stack web application for secure document upload, OCR processing, classification, and retrieval.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts |
| Backend | Python 3.10+, Flask, Flask-JWT-Extended, SQLAlchemy |
| Database | SQLite (zero config, file-based) |
| OCR | Tesseract via pytesseract, PyMuPDF for PDF rendering |
| Auth | JWT tokens (password + 4-digit PIN) |

---

## Prerequisites

- Node.js 18+ and npm
- Python 3.10+
- Tesseract OCR

### Install Tesseract

**macOS:**
```bash
brew install tesseract
```

**Ubuntu/Debian:**
```bash
sudo apt-get install tesseract-ocr
```

**Windows:**
https://github.com/UB-Mannheim/tesseract/wiki

> No database installation needed — the app uses SQLite which is built into Python and creates a local file automatically.

---

## Setup & Running

### 1. Backend (Flask)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python3 app.py
```

Backend runs at: **http://localhost:5000**

> **macOS note:** If you get "Port 5000 already in use", go to **System Settings → General → AirDrop & Handoff** and turn off **AirPlay Receiver**, then run again.

The SQLite database file (`smart_archive.db`) is created automatically in the `backend/` folder on first run — no setup needed.

### 2. Frontend (React)

Open a second terminal:

```bash
cd smart_archive
npm install --force
npm run dev
```

Frontend runs at: **http://localhost:5173**

> Use `npm install --force` on Mac (especially Apple Silicon M1/M2/M3) to avoid platform compatibility warnings.

Open **http://localhost:5173** in your browser, sign up for an account, and you're in.

---

## Project Structure

```
smart_archive/
├── backend/
│   ├── app.py                    Flask entry point & app factory
│   ├── config.py                 SQLite, JWT, upload config
│   ├── models.py                 SQLAlchemy models (User, Document, OcrMetadata)
│   ├── requirements.txt
│   ├── smart_archive.db          SQLite database (auto-created on first run)
│   ├── uploads/                  Uploaded files stored here
│   │
│   ├── routes/
│   │   ├── auth_routes.py        signup, login, pin-login, update-profile
│   │   └── document_routes.py    upload, list, delete, search, stats, serve-file
│   │
│   ├── services/
│   │   └── ocr_service.py        Tesseract OCR, classification, metadata extraction
│   │
│   └── database/
│       └── schema.sql            Reference SQL schema (not required for SQLite)
│
└── src/
    ├── lib/
    │   └── api.ts                All API calls (JWT-authenticated)
    ├── contexts/
    │   └── AuthContext.tsx       JWT auth context
    └── pages/
        ├── Dashboard.tsx         Live stats, charts from /api/stats
        ├── UploadPage.tsx        Drag & drop upload, offline queue, auto-sync
        ├── Documents.tsx         CRUD, preview modal, OCR metadata display
        ├── SearchPage.tsx        Debounced real-time search via /api/search
        └── SettingsPage.tsx      Edit profile, PIN, change password
```

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/signup` | — | Register new user |
| POST | `/api/login` | — | Login with password → JWT |
| POST | `/api/pin-login` | — | Login with 4-digit PIN → JWT |
| GET | `/api/me` | JWT | Get current user |
| PUT | `/api/update-profile` | JWT | Edit name, PIN, or password |
| POST | `/api/upload` | JWT | Upload file + run OCR |
| GET | `/api/documents` | JWT | List all documents |
| GET | `/api/document/<id>` | JWT | Get single document |
| DELETE | `/api/document/<id>` | JWT | Delete document + file |
| GET | `/api/file/<id>` | JWT | Serve file for preview/download |
| POST | `/api/process-ocr` | JWT | Re-run OCR on existing document |
| GET | `/api/search?q=` | JWT | Full-text search documents |
| GET | `/api/stats` | JWT | Dashboard statistics |

---

## Features

- **JWT Authentication** — email/password login and 4-digit PIN login
- **Document Upload** — drag & drop, multi-file, real-time progress bar
- **OCR Processing** — Tesseract extracts text from images (PNG, JPG) and PDFs
- **Auto Classification** — automatically sorts into Aadhaar, PAN, Driving License, Income Tax, Others
- **Metadata Extraction** — pulls name, DOB, gender, Aadhaar number, PAN number from OCR text
- **Document Management** — preview (image + PDF), download, delete, filter by category
- **Semantic Search** — searches across filename and extracted OCR text in real time
- **Dashboard Analytics** — pie chart by document type, bar chart by upload month
- **Offline Mode** — detects loss of connectivity, queues uploads, auto-syncs when back online
- **Settings** — edit display name, update PIN, change password
# Smart_Archive
