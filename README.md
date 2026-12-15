# FinChain AI

AI-assisted personal finance and tax dashboard: Supabase authentication and Postgres with Row Level Security, CSV statement import, tax estimation, ITR-1 pre-fill JSON, and PDF/CSV reports.

> Hackathon/demo project. Not production-ready and not a substitute for a licensed tax professional. Do not use with real financial data or real funds.

---

## 1. Repository layout (important)

This project lives in the **`FinChain-AI/`** folder. Run every command from inside it:

```
fintech-AI/                 <- outer workspace (ignore for app work; see §9)
└── FinChain-AI/            <- ACTUAL PROJECT (its own git repo)
    ├── backend/            <- Node.js + Express API             (port 5000)
    ├── frontend/           <- React 18 + Vite 5 + Tailwind      (port 5173)
    ├── supabase/           <- SQL migrations, schema, and RLS policies
    ├── blockchain/         <- placeholder (no contracts yet)
    ├── ai/                 <- placeholder
    ├── database/           <- legacy placeholder
    ├── docs/               <- SRS and notes
    ├── UI-Demo/            <- static HTML prototype (not served by the app)
    └── README.md
```

There is **one backend** (`FinChain-AI/backend`) and **one frontend** (`FinChain-AI/frontend`). The `backend/` and `frontend/` folders in the outer workspace are stale fragments from an interrupted Git merge and must not be used.

## 2. Tech stack

| Layer     | Technology                                             |
| --------- | ------------------------------------------------------ |
| Frontend  | React 18, Vite 5, Tailwind CSS 3, Recharts, React Router |
| Backend   | Node.js (>=18), Express 4                               |
| Auth      | Supabase Auth sessions and access tokens                 |
| Database  | Supabase Postgres with Row Level Security                 |
| Storage   | Private Supabase Storage bucket for financial reports     |
| Reports   | PDFKit (PDF) + CSV                                       |
| AI        | Optional OpenAI Chat Completions (`OPENAI_API_KEY`)     |
| Blockchain| **Not implemented** — `blockchain/` is a placeholder    |

## 3. Prerequisites

- Node.js 18 or newer (verified with Node 26 / npm 11)
- A Supabase project with Auth, Postgres, Realtime, and Storage enabled
- (Optional) OpenAI API key for live AI responses
- (Optional) OCR toolchain: Poppler `pdftotext`, GraphicsMagick, `pdf2pic`, `@tesseract.js-data/eng`

## 4. Backend setup (PowerShell)

```powershell
cd C:\Users\durga\OneDrive\Documents\fintech-AI\FinChain-AI\backend
npm install
Copy-Item .env.example .env
notepad .env          # fill in the Supabase project URL and publishable/anon key
npm run dev           # nodemon, or: npm start
```

Before starting the app, apply [`supabase/migrations/20261216000000_finchain_core.sql`](./supabase/migrations/20261216000000_finchain_core.sql) to the Supabase project using the Supabase SQL Editor or Supabase CLI. It creates the user-owned tables, account-creation profile trigger, private report bucket, RLS policies, and dashboard summary function.

Health check: `curl http://localhost:5000/api/health`. It reports degraded status until the migration has been applied.

## 5. Frontend setup (PowerShell)

```powershell
cd C:\Users\durga\OneDrive\Documents\fintech-AI\FinChain-AI\frontend
npm install
Copy-Item .env.example .env   # configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev                   # http://localhost:5173
npm run build                 # production build in dist/
```

For local development only, Vite can also read the existing public Supabase URL and
publishable key from `backend/.env` (`NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) as a convenience. Production builds should
set the required `VITE_SUPABASE_*` variables in the frontend build environment.

## 6. Environment variables

### `backend/.env`

| Variable         | Required | Purpose                                              |
| ---------------- | -------- | ---------------------------------------------------- |
| `PORT`           | no       | API port (default `5000`)                             |
| `SUPABASE_URL`   | **yes**  | Supabase project URL                                  |
| `SUPABASE_ANON_KEY` | **yes** | Supabase publishable/anon key; never use service role |
| `CORS_ORIGIN`    | no       | Comma-separated allowed origins (default `http://localhost:5173`) |
| `OPENAI_API_KEY` | no       | Backend-only key for live AI chat/insights; otherwise demo text |

### `frontend/.env`

| Variable       | Purpose                                         |
| -------------- | ----------------------------------------------- |
| `VITE_API_URL` | Optional API base including `/api`; defaults to same-origin `/api` |
| `VITE_SUPABASE_URL` | Supabase project URL; required for auth and direct Realtime |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase publishable/anon key; protected by RLS |

During local development, Vite proxies `/api` requests to `http://localhost:5000`.
Set `FINCHAIN_API_TARGET` in the environment running Vite to use a different backend
for development, or set `VITE_API_URL` to the full backend API URL. Configure the
production web server to proxy `/api` to the backend when using the same-origin default.
Keep `OPENAI_API_KEY` in `backend/.env`; never add it to a `VITE_*` variable or browser code.
The Supabase anon/publishable key is intentionally public. Do not put a service-role or
secret key in either frontend configuration or the client bundle.

Templates: `backend/.env.example`, `frontend/.env.example`. Real `.env` files, `backend/keys/`, `backend/uploads/`, `backend/reports/`, and generated `backend/itr-files/` are git-ignored.

## 7. API surface

All data routes except `/`, `/api/health` require `Authorization: Bearer <Supabase access token>`.
Signup and login use Supabase Auth directly from the frontend; there are no backend JWT auth routes.

| Method | Route                          | Purpose                                  |
| ------ | ------------------------------ | ---------------------------------------- |
| GET    | `/api/profile`                 | Current profile/settings                 |
| PUT    | `/api/profile`                 | Update profile/settings                  |
| GET    | `/api/dashboard`               | RLS-scoped financial summary              |
| GET    | `/api/dashboard/transactions`  | User-owned transaction list               |
| POST   | `/api/upload`                  | Upload CSV statement (PDF returns 501)   |
| POST   | `/api/tax/calculate`           | Old vs new regime estimate               |
| GET    | `/api/itr/summary`             | Dashboard readiness/tax summary          |
| GET    | `/api/itr/draft`               | Retrieve saved ITR draft                 |
| POST   | `/api/itr/profile`             | Save/autosave ITR profile                |
| POST   | `/api/itr/generate`            | Generate and persist ITR-1 pre-fill JSON |
| GET    | `/api/itr/download/:draftId`   | Authenticated ITR JSON download          |
| POST   | `/api/ai/chat`                 | Finance chatbot                          |
| GET    | `/api/ai/insights`             | Spending insights                        |
| GET    | `/api/report`                  | List user-owned saved reports            |
| GET    | `/api/report/generate`         | Generate PDF report + SHA-256 fingerprint |
| GET    | `/api/report/download/:reportId` | Authenticated PDF download from Storage |
| GET    | `/api/report/csv/:reportId`    | ITR draft CSV                            |
| GET/PUT | `/api/workspace`               | Read/save user-specific workspace state  |
| POST   | `/api/bank/initiate`           | Simulated account-aggregator consent     |
| GET    | `/api/bank/status/:consentId`  | Consent/link status                      |
| POST   | `/api/pan/verify`              | Simulated PAN format verification        |

## 8. Security notes

- **Private key rotation:** the previously exposed `backend/keys/private.pem` was unused by any code and is **not tracked in Git**. It has been removed from the working tree. When on-chain notarisation is implemented, generate a fresh keypair outside the repo and never commit `.pem` files:

  ```powershell
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out C:\keys\finchain-private.pem
  openssl rsa -in C:\keys\finchain-private.pem -pubout -out C:\keys\finchain-public.pem
  ```

- Backend APIs validate Supabase access tokens and make database calls with the user's token; no service-role key is used.
- RLS scopes profiles, transactions, ITR drafts, chatbot messages, reports, bank consents, workspace state, and report files to `auth.uid()`.
- CORS is restricted to `CORS_ORIGIN` instead of allowing every origin.
- ITR/report downloads are authenticated and scoped to the owning user; PDFs live in a private Storage bucket.
- Uploaded CSV files are size-limited (10 MB), extension-filtered, and deleted after processing.
- No secrets, `.env` files, keys, or generated PII are committed. Never commit `backend/sandbox-registration.json` (contains sandbox registration material).

## 9. About the outer workspace (why `npm run dev` failed)

`C:\Users\durga\OneDrive\Documents\fintech-AI` is a **separate Git repository** in the middle of an unfinished merge with `origin/main`. Its local `HEAD` tracks only an embedded-repo pointer (`FinChain-AI`) and its `backend/` + `frontend/` folders contain leftover merge fragments — `backend/package-lock.json` is an empty 86-byte lock created by `npm install` with **no** `package.json`.

This is why `npm install` / `npm run dev` there produced `ENOENT`: there was never a manifest to run. Do not create a new `package.json` there. Resolve the merge deliberately (with backup) before committing anything in the outer repo.

## 10. Database and migration

The migration creates `profiles`, `transactions`, `itr_drafts`, `chat_messages`,
`reports`, `bank_consents`, and `workspaces`; it also creates the private
`financial-reports` Storage bucket. RLS policies restrict each row/object to its
authenticated owner. `profiles` is created when a Supabase Auth user registers, and
the migration backfills profiles for existing Supabase Auth users.

The migration is not applied automatically by the app. Apply it in the target project
before signup or API use. Existing accounts/data from the previous MongoDB/JWT app are
not automatically migrated; create Supabase Auth accounts and import any needed data
through a separately reviewed migration. The old MongoDB database is not modified.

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
