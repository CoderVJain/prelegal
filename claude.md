# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The user can carry out AI chat in order to establish what document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@category.json

The current implementation supports all 11 document types via AI chat with full user authentication and document persistence.

## Development process

When instructed to build a feature:
1. Use your Atlassian tools to read the feature instructions from Jira
2. Develop the feature - do not skip any step from the feature-dev 7 step process
3. Thoroughly test the feature with unit tests and integration tests and fix any issues
4. Submit a PR using your github tools

## AI design

When writing code to make calls to LLMs, use your Cerebras skill to use LiteLLM via OpenRouter to the `openrouter/openai/gpt-oss-120b:free` model with Cerebras as the inference provider. You should use Structured Outputs so that you can interpret the results and populate fields in the legal document.

There is an OPENROUTER_API_KEY in the .env file in the project root.

## Technical design

The entire project should be packaged into a Docker container.  
The backend should be in backend/ and be a uv project, using FastAPI.  
The frontend should be in frontend/  
The database should use SQLLite and be created from scratch each time the Docker container is brought up, allowing for a users table with sign up and sign in.  
Consider statically building the frontend and serving it via FastAPI, if that will work.  
There should be scripts in scripts/ for:  
```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```
Backend available at http://localhost:8000

## Color Scheme
- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`

## Implementation status

### PL-4 — V1 foundation (Done)
- **Backend** (`backend/`, FastAPI + uv): serves the catalog/template APIs and the statically built frontend; SQLite recreated on startup; foundation tests.
- **Frontend** (`frontend/`, Next.js static export): fake login (no auth yet), platform catalog, markdown editor with live preview, and a structured **Mutual NDA creator** (form + live preview + client-side PDF export).
- **Mutual NDA editor**: brand-palette two-panel layout (form ~42% / live preview ~58%), responsive stacking on small screens.
- **Scripts**: `scripts/start-windows.ps1` / `stop-windows.ps1`.
- **Docker**: multi-stage `Dockerfile` (Node builds the static frontend, then a uv/FastAPI runtime serves it). Build `docker build -t prelegal .`, run `docker run -p 8000:8000 prelegal`, app at http://localhost:8000.

### PL-5 — AI chat for Mutual NDA (Done, merged to `main` via PR #8; Jira PL-5 = Done)

Done:
- **Backend `POST /api/chat`** (`backend/app/chat.py`): LiteLLM with structured outputs; the model returns its next `reply` plus the full NDA field set, mapped back to the frontend `NdaFormData` shape. Stateless (frontend resends history + current data each turn).
- **Model: `groq/llama-3.3-70b-versatile`** via Groq (LiteLLM reads `GROQ_API_KEY` from `.env`). Replaced the slow `nvidia/nemotron-3-super-120b-a12b:free` (~56-81s/turn). Live turns now run in **~0.8-1.3s** and honor strict JSON-schema structured outputs. (gpt-oss on Groq does NOT honor structured outputs, so it was not used.)
- **Reply artifacts resolved**: Llama on Groq returns clean replies (no stray JSON punctuation), and the reply text now matches the extracted field values.
- **Guided interviewer**: the assistant leads the conversation, walking the user through the cover-page fields in a fixed order (companies -> signatories -> notice addresses -> purpose -> effective date -> MNDA term -> confidentiality term -> governing law/jurisdiction). Every reply ends with a question about the next empty field, proposes sensible defaults for the date/term/law fields, and stops once all fields are filled.
- **TLS through corp proxy**: `truststore.inject_into_ssl()` so the backend's outbound HTTPS uses the OS trust store (mirrors `uv --native-tls`).
- **Graceful failure**: upstream LLM errors surface as a clean `502`, shown in chat as a friendly message.
- **Frontend `NdaChat.tsx`** built: chat panel (replaces the form) on the left; `onChange` feeds shared `data` state in `NdaCreator.tsx`, driving both the live preview and PDF export.
- **Tests**: `backend/tests/test_chat.py` — 4 mapping unit tests + 2 endpoint tests (200 success + 502 upstream-failure), all passing. Frontend builds clean (Next 16.2.7).
- **End-to-end verified**: `frontend/shot.mjs` (Playwright) drives a real browser turn against a live backend + Groq; the chat turn reliably fills the preview (purpose, parties, MNDA/confidentiality terms, governing law/jurisdiction). Screenshot at `scripts/_shots/chat.png` (gitignored).
- **Shipped**: committed, merged to `main` via PR #8, and Jira PL-5 transitioned to Done.

Possible follow-ups (not in PL-5 scope):
- The model sometimes picks "until terminated" over the suggested 1-year MNDA-term default; enforce strictly if desired.
- Clause-level edits to the fixed Common Paper Standard Terms would need a new "Modifications" cover-page field (Common Paper model: overrides go on the cover page).

### PL-6 — Expand to all supported document types (Done, merged to `main` via PR #9; Jira PL-6 = Done)

Done:
- **Every catalog document now opens the guided AI-chat creator**, not just the Mutual NDA. All documents share one Cover Page (the NDA cover page, per design); only the Standard Terms differ, loaded from the selected template. This gives a separate chat assistant per document with no duplicated component code.
- **Backend `POST /api/chat`** (`backend/app/chat.py`): `ChatRequest` gained `doc_name`; the system prompt is parameterized by it and lists the catalog so the assistant can handle off-catalog requests (explains it cannot generate that document and recommends the closest supported one). `Extraction` fields are now optional and sent via a **non-strict** `json_schema` response format (Groq rejects strict schemas unless every property is present each turn); `to_form_data` merges the model's partial output onto the values the frontend carries forward. Empty replies get a safe fallback, and a single retry covers transient Groq errors (the old `num_retries` path was broken — `tenacity` is not installed).
- **Current date in prompt**: `build_messages` injects `date.today()` and instructs the assistant to use it for "today"/the Effective Date and never guess a date from another year (the model previously defaulted to a stale 2024 date).
- **Frontend**: `app/editor/page.tsx` routes all catalog docs to the generic `NdaCreator` (looks up the display name from the catalog, trimming the NDA's "(Standard Terms)"/"(Cover Page)" suffix). `NdaCreator` fetches the document's template and renders its Standard Terms (via `marked`) beside the shared cover page; `NdaChat` personalizes its greeting and sends `doc_name`; `NdaPreview` renders the cover page plus the template-driven Standard Terms.
- **Download is now print-to-PDF** of the live preview (`window.print()` + print CSS in `globals.css`). This removed the ~170-line `NdaPdfDocument.tsx` that duplicated the cover-page layout and dropped the `@react-pdf/renderer` dependency — one faithful download path for every document type.
- **Tests**: `backend/tests/test_chat.py` now 16 passing (added doc_name/catalog prompt, carry-forward merge, empty-reply fallback, and today's-date injection). Frontend builds clean (Next 16.2.7).
- **End-to-end verified**: Playwright run against a live backend + Groq on a non-NDA document (Cloud Service Agreement) — correct title, CSA Standard Terms rendered, and the chat turn fills the cover page (parties, governing law/jurisdiction, terms). Unsupported-document handling and today's-date handling verified live (an "employment contract" request is declined with the closest supported suggestion; "use today's date" fills the real current date).
- **Shipped**: committed, merged to `main` via PR #9, and Jira PL-6 transitioned to Done.

### PL-7 — Multiple users, document persistence, polish, disclaimer (In review)

Done:
- **Real auth (email + password)**: `backend/app/auth.py` stores salted PBKDF2-HMAC-SHA256 password hashes (standard library, no new deps). Sign-up/login issue a random session token kept in a `sessions` table; a `current_user` FastAPI dependency resolves the `Authorization: Bearer` token. Routes `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me` in `api.py`. Emails are normalized (trim + lowercase); duplicate sign-up is 409, bad credentials 401, short password (<6) 400.
- **Document persistence**: `backend/app/db.py` schema gained `sessions` and `documents` tables (plus password columns on `users`) and a `connect()` row-factory helper; still rebuilt on every startup. `backend/app/documents.py` provides per-user create/list/get/update of the structured cover-page field values (stored as JSON). Routes `GET/POST /api/documents` and `GET/PUT /api/documents/{id}`, all auth-scoped to the owner.
- **Frontend auth**: `lib/auth.ts` keeps the token + email in `localStorage` and exposes `authFetch`. `app/page.tsx` is a redesigned sign-in/sign-up screen; `platform` and `editor` guard on the token (replacing the old fake `sessionStorage` flag). On a 401 from `/api/documents` (token outlived a restarted DB) the platform signs out cleanly.
- **Save & revisit**: the editor header has a document-name field and a Save/Update button (`NdaCreator` POSTs a new document or PUTs the loaded one). The platform shows a **"Your documents"** grid (most-recent first); opening one routes to `/editor/?id=<n>`, which loads the saved field values and re-renders the preview/PDF.
- **SaaS polish**: login, platform, and editor header rebuilt in Tailwind with the brand palette (consistent with the chat editor). Removed the now-unused hand-written CSS classes from `globals.css` (kept `.standard-terms` + print rules).
- **Disclaimer**: `NdaPreview` shows a "Draft — for review only … not legal advice … have it reviewed by a qualified attorney" callout inside the document, so it also prints into the downloaded PDF.
- **Tests**: new `test_auth.py` (7) and `test_documents.py` (5); full suite 28 passing. Frontend builds clean (Next 16.2.7).
- **End-to-end verified**: Playwright run against a live backend — sign-up routes to the platform, opening a template shows the disclaimer, naming + Save persists, the doc appears under "Your documents", and reopening loads it (button reads "Update"). Auth/document endpoints verified live via curl (signup/login, 409/401/400 cases, document CRUD, per-user scoping).
