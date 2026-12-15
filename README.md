# FinChain AI

AI-assisted personal finance and tax dashboard: JWT authentication, CSV statement import, tax estimation, ITR-1 pre-fill JSON, and PDF/CSV reports.

> Hackathon/demo project. Not production-ready and not a substitute for a licensed tax professional. Do not use with real financial data or real funds.

---

## 1. Repository layout (important)

This project lives in the **`FinChain-AI/`** folder. Run every command from inside it:

```
fintech-AI/                 <- outer workspace (ignore for app work; see §9)
└── FinChain-AI/            <- ACTUAL PROJECT (its own git repo)
    ├── backend/            <- Node.js + Express + MongoDB API  (port 5000)
    ├── frontend/           <- React 18 + Vite 5 + Tailwind      (port 5173)
    ├── blockchain/         <- placeholder (no contracts yet)
    ├── ai/                 <- placeholder
    ├── database/           <- placeholder (MongoDB is external)
    ├── docs/               <- SRS and notes
    ├── UI-Demo/            <- static HTML prototype (not served by the app)
    └── README.md
```

There is **one backend** (`FinChain-AI/backend`) and **one frontend** (`FinChain-AI/frontend`). The `backend/` and `frontend/` folders in the outer workspace are stale fragments from an interrupted Git merge and must not be used.

## 2. Tech stack

| Layer     | Technology                                             |
| --------- | ------------------------------------------------------ |
| Frontend  | React 18, Vite 5, Tailwind CSS 3, Recharts, React Router |
| Backend   | Node.js (>=18), Express 4, Mongoose 8                   |
| Auth      | JWT (`jsonwebtoken`) + bcrypt password hashing          |
| Database  | MongoDB (local or Atlas)                                |
| Reports   | PDFKit (PDF) + CSV                                       |
| AI        | Optional OpenAI Chat Completions (`OPENAI_API_KEY`)     |
| Blockchain| **Not implemented** — `blockchain/` is a placeholder    |

## 3. Prerequisites

- Node.js 18 or newer (verified with Node 26 / npm 11)
- MongoDB running locally or an Atlas connection string
- (Optional) OpenAI API key for live AI responses
- (Optional) OCR toolchain: Poppler `pdftotext`, GraphicsMagick, `pdf2pic`, `@tesseract.js-data/eng`

## 4. Backend setup (PowerShell)

```powershell
cd C:\Users\durga\OneDrive\Documents\fintech-AI\FinChain-AI\backend
npm install
Copy-Item .env.example .env
notepad .env          # fill in MONGO_URI and JWT_SECRET
npm run dev           # nodemon, or: npm start
```

`npm run dev` fails with `ENOENT ... package.json` if you run it from the outer `fintech-AI\backend` folder — that folder intentionally has no manifest. Always run from `FinChain-AI\backend`.

Generate a strong JWT secret:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Health check: `curl http://localhost:5000/api/health`

## 5. Frontend setup (PowerShell)

```powershell
cd C:\Users\durga\OneDrive\Documents\fintech-AI\FinChain-AI\frontend
npm install
Copy-Item .env.example .env   # optional; defaults to same-origin /api via Vite proxy
npm run dev                   # http://localhost:5173
npm run build                 # production build in dist/
```

## 6. Environment variables

### `backend/.env`

| Variable         | Required | Purpose                                              |
| ---------------- | -------- | ---------------------------------------------------- |
| `PORT`           | no       | API port (default `5000`)                             |
| `MONGO_URI`      | **yes**  | MongoDB connection string                            |
| `JWT_SECRET`     | **yes**  | JWT signing secret (server refuses to start without it) |
| `CORS_ORIGIN`    | no       | Comma-separated allowed origins (default `http://localhost:5173`) |
| `OPENAI_API_KEY` | no       | Backend-only key for live AI chat/insights; otherwise demo text |

### `frontend/.env`

| Variable       | Purpose                                         |
| -------------- | ----------------------------------------------- |
| `VITE_API_URL` | Optional API base including `/api`; defaults to same-origin `/api` |

During local development, Vite proxies `/api` requests to `http://localhost:5000`.
Set `FINCHAIN_API_TARGET` in the environment running Vite to use a different backend
for development, or set `VITE_API_URL` to the full backend API URL. Configure the
production web server to proxy `/api` to the backend when using the same-origin default.
Keep `OPENAI_API_KEY` in `backend/.env`; never add it to a `VITE_*` variable or browser code.

Templates: `backend/.env.example`, `frontend/.env.example`. Real `.env` files, `backend/keys/`, `backend/uploads/`, `backend/reports/`, and generated `backend/itr-files/` are git-ignored.

## 7. API surface

All routes except `/` and `/api/health` require `Authorization: Bearer <token>`.

| Method | Route                          | Purpose                                  |
| ------ | ------------------------------ | ---------------------------------------- |
| POST   | `/api/auth/signup`             | Create account, returns JWT              |
| POST   | `/api/auth/login`              | Login, returns JWT                       |
| GET    | `/api/profile`                 | Current profile/settings                 |
| PUT    | `/api/profile`                 | Update profile/settings                  |
| GET    | `/api/dashboard`               | Aggregated transaction summary           |
| POST   | `/api/upload`                  | Upload CSV statement (PDF returns 501)   |
| POST   | `/api/tax/calculate`           | Old vs new regime estimate               |
| GET    | `/api/itr/summary`             | Dashboard readiness/tax summary          |
| POST   | `/api/itr/profile`             | Save ITR profile                         |
| POST   | `/api/itr/generate`            | Generate ITR-1 pre-fill JSON             |
| GET    | `/api/itr/download/:fileName`  | Authenticated ITR JSON download          |
| POST   | `/api/ai/chat`                 | Finance chatbot                          |
| GET    | `/api/ai/insights`             | Spending insights                        |
| GET    | `/api/report/generate`         | Generate PDF report + SHA-256 fingerprint |
| GET    | `/api/report/download/:fileName` | Authenticated PDF download             |
| GET    | `/api/report/csv/:reportId`    | ITR draft CSV                            |
| POST   | `/api/bank/initiate`           | Simulated account-aggregator consent     |
| GET    | `/api/bank/status/:consentId`  | Consent/link status                      |
| POST   | `/api/pan/verify`              | Simulated PAN format verification        |

## 8. Security notes

- **Private key rotation:** the previously exposed `backend/keys/private.pem` was unused by any code and is **not tracked in Git**. It has been removed from the working tree. When on-chain notarisation is implemented, generate a fresh keypair outside the repo and never commit `.pem` files:

  ```powershell
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out C:\keys\finchain-private.pem
  openssl rsa -in C:\keys\finchain-private.pem -pubout -out C:\keys\finchain-public.pem
  ```

- The server now refuses to start without `JWT_SECRET` (no insecure fallback) and without `MONGO_URI`.
- CORS is restricted to `CORS_ORIGIN` instead of allowing every origin.
- ITR/report downloads are authenticated and scoped to the owning user; generated files are no longer served by a global static mount.
- Uploaded CSV files are size-limited (10 MB), extension-filtered, and deleted after processing.
- No secrets, `.env` files, keys, or generated PII are committed. Never commit `backend/sandbox-registration.json` (contains sandbox registration material).

## 9. About the outer workspace (why `npm run dev` failed)

`C:\Users\durga\OneDrive\Documents\fintech-AI` is a **separate Git repository** in the middle of an unfinished merge with `origin/main`. Its local `HEAD` tracks only an embedded-repo pointer (`FinChain-AI`) and its `backend/` + `frontend/` folders contain leftover merge fragments — `backend/package-lock.json` is an empty 86-byte lock created by `npm install` with **no** `package.json`.

This is why `npm install` / `npm run dev` there produced `ENOENT`: there was never a manifest to run. Do not create a new `package.json` there. Resolve the merge deliberately (with backup) before committing anything in the outer repo.

## 10. Database

MongoDB collections are created by Mongoose on first write: `users` and `bankconsents`. Ensure `MONGO_URI` points to a reachable database; the server exits if the initial connection fails.

## 11. Blockchain integration status

There is **no** smart contract, deployment script, RPC client, or hash-notarisation code. `blockchain/package-lock.json` is an empty artifact. The dashboard/report UI no longer claims on-chain verification; reports expose a local SHA-256 fingerprint only.

## 12. Optional PDF OCR

`backend/utils/ocr.js` can read PDF statements but is not wired into the upload route. PDF uploads return `501` rather than inserting placeholder transactions. To enable OCR, install `pdf2pic` and `@tesseract.js-data/eng` and the Poppler/GraphicsMagick system binaries, then call `extractTextFromPDF` from `routes/upload.js`.

## 13. Verification commands

```powershell
# backend syntax + module load (with a dummy env)
cd ...\FinChain-AI\backend
npm run check
npm test
node -e "require('./routes/itr'); require('./routes/report'); console.log('routes ok')"

# frontend production build
cd ...\FinChain-AI\frontend
npm run check
```

## 14. Team & license

Built for a hackathon by Rishi (backend), Manogya (blockchain), Kruthi & Ananya (frontend), Zunairah (presentation). Demo/hackathon use only.
