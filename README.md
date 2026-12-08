# MSME GST Autopilot (India)

Full-stack local web application that automates Indian GST compliance (`GSTR-1`, `GSTR-2B`, and `GSTR-3B`) for MSMEs.

## Architecture

- `backend/` — FastAPI + Pydantic engine for Mod-36 GSTIN verification (with optional `gstinapi.in` live lookup), Place-of-Supply pre-flight checks, fuzzy 3-way `GSTR-2B` vs. Purchase Register reconciliation, and Section 49A/49B `GSTR-3B` tax offset math.
- `frontend/` — React + Vite + Tailwind CSS **MSME GST Command Center**.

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

### 3. Verification Checklist
1. Open `http://localhost:8000/docs` and confirm FastAPI Swagger UI loads.
2. Open `http://localhost:5173` and verify the demo payload loads from the backend.
3. Test verifying `00AAAAA0000A1ZT` in the GSTIN quick-verifier bar.
4. Click **1-Click Auto-Fix Tax Head** on `INV-2026-884`, confirm the error badge clears, and click **Approve & File Returns via EVC**.
