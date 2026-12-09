# Oolka MSME GST Agent (prototype)

A local prototype for a proposed GST desk inside the Oolka experience. It focuses on the recurring owner job of tracking buyer and supplier invoices, understanding tax flow across GSTR-1 / GSTR-2B / GSTR-3B, and resolving exceptions with an agent that prepares the work while the owner approves external actions. Oolka does not currently advertise this GST capability; this is an assignment concept, not a live Oolka feature.

## Architecture

- `backend/` — FastAPI + Pydantic engine for Mod-36 GSTIN verification (with optional `gstinapi.in` live lookup), Place-of-Supply pre-flight checks, fuzzy 3-way `GSTR-2B` vs. Purchase Register reconciliation, and Section 49A/49B `GSTR-3B` tax offset math.
- `frontend/` — React + Vite + Tailwind CSS Oolka-style GST desk with an agent action queue, invoice reconciliation, bilingual guide, and tax summary.
- `docs/assignment_submission.md` — assignment narrative: confidential research handling, two priority problems, agent journeys, and prototype scope.

## Quick Start (macOS)

### 1. Start Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

### 2. Start Frontend
```bash
cd frontend
npm install
npm run dev -- --port 5173
```

### 3. Local demo walkthrough
1. Open `http://localhost:8000/docs` and confirm FastAPI Swagger UI loads.
2. Open `http://localhost:5173` and verify the demo payload loads from the backend.
3. Test verifying `00AAAAA0000A1ZT` in the GSTIN quick-verifier bar.
4. Review the two Oolka GST agent cards. Open a supplier follow-up draft, then review the sales checks and proposed tax-head correction. The EVC flow is a local simulation and does not file with GSTN.


### Optional assistant setup

The in-app guide works without an API key using a built-in bilingual fallback. To enable generated English/Hindi replies, set `CF_ACCOUNT_ID`, `CF_API_TOKEN`, and optionally `CF_AI_MODEL` in `backend/.env`. The Cloudflare token stays on the backend. Questions are not saved by this app; GSTIN, PAN, and phone patterns are redacted before a configured provider call. Avoid entering private invoice or bank details.


## Assignment material

See [docs/assignment_submission.md](docs/assignment_submission.md) for the discovery framing, prioritisation, end-to-end agent flows, evidence handling, and proposed deck storyline. Partner interviews were confidential; no raw interview content or recording links are included in this repository.
