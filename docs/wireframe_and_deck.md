# MSME GST Autopilot — UI Wireframe & 4-Slide Deck

> [!NOTE]
> **Figma & Google Slides/Sheets note:** I do not currently have Figma or Google Slides/Sheets plugins connected in this workspace, so I created the wireframe and 4-slide deck content here first. You can install the **Figma** and **Google Slides / Google Sheets** plugins from the cards in chat so I can push these directly into your Figma file and Google deck.

---

## Part 1: UI Wireframe (MSME GST Command Center)

### Layout Hierarchy
1. **Top Command Bar (Sticky Header)**
   - Left: Brand mark + `MSME GST Autopilot` + Business Name (`Apex Precision Components Pvt Ltd`), GSTIN pill (`29AABCU9603R1ZM`), Return Period badge (`November 2026`).
   - Right:
     - Status indicator: `1 Outward Error Blocking Filing` (amber/red) → flips to `Ready to File` (emerald) once resolved.
     - Primary CTA: **`Approve & File Returns via EVC`** (disabled until `sales_audit.error_count === 0`; when clicked, opens/shows mock GSTN ARN receipt `AA291126048192K`).

2. **Live GSTIN Quick-Verifier Bar**
   - Full-width compact utility strip below header:
     - Label: `Quick GSTIN Check (Mod-36 / Live API)`
     - Input box (`15-char GSTIN`, prefill/quick-test button for sandbox `00AAAAA0000A1ZT`) + **`Verify GSTIN`** button.
     - Inline result badge: Valid/Invalid pill + State (`Karnataka (29)` / `State Code 00`) + Source badge (`OFFLINE_MOD36_ENGINE` or `LIVE_GSTIN_API`).

3. **4 First-Principles Financial KPI Cards (4-column responsive grid)**
   - **Card 1 — 1. Output Tax (Sales):** Total `GSTR-1` outward tax liability (`₹`) + IGST/CGST/SGST split.
   - **Card 2 — 2. Verified ITC (GSTR-2B):** Claimable ITC from matched/mismatched `GSTR-2B` + opening ITC (`₹`).
   - **Card 3 — Blocked / At-Risk ITC:** Highlighted in **amber** — sum of missing-in-2B ITC + positive variances + count of non-compliant / blocked suppliers.
   - **Card 4 — 3. Net Cash Payable:** Exact cash outflow (`₹`) after Section 49A/49B IGST → CGST/SGST cross-utilization.

4. **Interactive Reconciliation & Filing Workspace (3 Tabs)**
   - **Tab 1: Purchase & ITC Reconciliation (`GSTR-2B` vs Books)**
     - Unified table columns: `Invoice #` | `Supplier & GSTIN` | `Books Tax` | `Portal (2B) Tax` | `Eligible ITC` | `Status` | `Action`.
     - Status pills:
       - `MATCHED` (emerald)
       - `AMOUNT_MISMATCH` (amber, with `Fuzzy Match` badge e.g. `MIP/0908` ↔ `MIP-908`)
       - `MISSING_IN_2B` (red/amber)
       - `BLOCKED_SEC_17_5` (slate/muted)
     - Action on non-compliant/missing/mismatched rows: **`Nudge on WhatsApp`** button → opens a modal preview (and `wa.me` deep link) pre-filled with supplier name, exact invoice #, and blocked/at-risk ITC amount.
   - **Tab 2: Outward Sales Pre-Flight Check (`GSTR-1`)**
     - Lists outward invoices with validation status & flagged Place-of-Supply / GSTIN checksum issues.
     - Error row (e.g. `INV-2026-884`, POS `27` MH billed with `CGST+SGST` instead of `IGST`) shows exact error reasons and a **`1-Click Auto-Fix Tax Head`** button that converts `CGST + SGST` → `IGST`, re-runs `/api/v1/gst/run-autopilot`, updates all KPI cards + GSTR-3B ledger, and unlocks EVC filing.
   - **Tab 3: GSTR-3B Ledger Breakdown**
     - 4-row × 4-column settlement matrix (`IGST`, `CGST`, `SGST`, `Total`):
       1. Output Liability (`GSTR-1`)
       2. Eligible ITC (`Opening + GSTR-2B`)
       3. Net Cash Payable (after Sec 49A/49B IGST cross-offset)
       4. Closing ITC Carryforward

### ASCII Wireframe

```text
+-----------------------------------------------------------------------------------+
| [Logo] MSME GST Autopilot   Apex Precision Components Pvt Ltd | 29AABCU9603R1ZM   |
| Return Period: November 2026          [!] 1 Issue Blocking   [Approve & File EVC] |
+-----------------------------------------------------------------------------------+
| GSTIN Quick-Verifier: [ 00AAAAA0000A1ZT      ] [Verify] [Test Sandbox] -> VALID   |
+-----------------------------------------------------------------------------------+
| +-----------------+ +-----------------+ +-------------------+ +-----------------+ |
| | 1. Output Tax   | | 2. Verified ITC | | Blocked / At-Risk | | 3. Net Cash     | |
| | Rs 2,45,000     | | Rs 1,82,200     | | Rs 24,600 (Amber) | | Rs 62,800       | |
| +-----------------+ +-----------------+ +-------------------+ +-----------------+ |
+-----------------------------------------------------------------------------------+
| [ Purchase & ITC Recon ] [ Outward Sales Pre-Flight (1) ] [ GSTR-3B Ledger ]      |
+-----------------------------------------------------------------------------------+
| Invoice #    | Supplier / GSTIN      | Books   | GSTR-2B | Status        | Action |
|--------------|-----------------------|---------|---------|---------------|--------|
| SBS/26-27/412| Shree Balaji Steels   | 22,000  | 0       | MISSING_IN_2B | [WA]   |
| MIP/0908     | Metro Packaging [FUZ] | 18,500  | 15,900  | MISMATCH      | [WA]   |
| KCS-2026-11  | Kaveri Cloud & ERP    | 144,500 | 144,500 | MATCHED       | —      |
| FFC-889      | FreshFeast Catering   | 3,600   | 3,600   | SEC 17(5)     | —      |
+-----------------------------------------------------------------------------------+
```

---

## Part 2: 4-Slide Deck — Problem & Our Approach

### Slide 1 — Title & The MSME GST Pain Point
- **Title:** MSME GST Autopilot: Zero-Stress Compliance from First Principles
- **Subtitle:** Eliminating ITC leakage, tax-head errors, and working-capital lockup for Indian MSMEs
- **Key Points:**
  - Every month, 1.4+ crore GST-registered businesses reconcile three fragmented ledgers: **GSTR-1** (Sales), **GSTR-2B** (Supplier-filed ITC), and **GSTR-3B** (Net Cash Settlement).
  - Manual spreadsheet reconciliation misses supplier non-filing (`MISSING_IN_2B`), formatting quirks (`MIP/0908` vs `MIP-908`), and interstate `IGST` vs `CGST+SGST` errors.
  - Result: **Blocked Input Tax Credit (working capital trapped)**, **GSTN portal rejections**, and **late fees/interest penalties**.

### Slide 2 — The Problem Deconstructed (First-Principles View)
- **Title:** Why Traditional GST Tools Fail MSMEs
- **Three Failure Modes:**
  1. **Outward Liability Errors (`GSTR-1`):** Incorrect buyer GSTINs or charging `CGST+SGST` on interstate supplies (`POS != Home State`) causes filing blocks and buyer disputes.
  2. **Silent ITC Leakage (`GSTR-2B`):** Claiming ITC not reflected in `GSTR-2B` triggers automated Rule 36(4) / Section 16(2)(aa) notices; naive exact-match scripts miss valid invoices with minor formatting or ₹1–2 rounding diffs.
  3. **Suboptimal Cash Settlement (`GSTR-3B`):** Misapplying Section 49A/49B IGST cross-utilization order (`IGST → CGST → SGST`) causes MSMEs to overpay cash while carrying unused credit.

### Slide 3 — Our Solution: 3-Engine Autopilot Architecture
- **Title:** Automated Pre-Flight, Fuzzy Reconciliation & Tax Offset Engine
- **Core Capabilities:**
  1. **GSTIN & Pre-Flight Validator:** Instant offline **Mod-36 check-digit verification** + optional live `gstinapi.in` lookup, paired with **1-Click Auto-Fix** for Place-of-Supply tax-head errors.
  2. **Fuzzy 3-Way Purchase Recon Engine:** Normalizes invoice IDs (`MIP/0908` ↔ `MIP-908`), enforces `₹2` rounding tolerance, flags Section 17(5) blocked credits, and enables **1-Click WhatsApp Supplier Nudges** for missing `GSTR-2B` invoices.
  3. **Deterministic Section 49A/49B Settlement:** Automatically exhausts `IGST` ITC across `IGST → CGST → SGST` before tapping `CGST`/`SGST` balances to minimize net cash outflow.

### Slide 4 — Demo Impact & Tech Stack
- **Title:** Real-Time Command Center Built for Speed & Auditability
- **Live Scenario (Apex Precision Components Pvt Ltd, Bengaluru):**
  - Detects & auto-fixes interstate `INV-2026-884` (`CGST+SGST → IGST`) in 1 click, unlocking EVC filing.
  - Fuzzy-matches `MIP/0908` against `MIP-908`, isolates `₹22,000` missing `GSTR-2B` ITC (`Shree Balaji Steels`), and excludes `₹3,600` Sec 17(5) blocked catering credit.
  - Computes exact **Net Cash Payable** & closing ITC carryforward in real time.
- **Stack:** Python + FastAPI (Pydantic domain schemas, Mod-36 + Section 49A/49B engine) · React + Vite + Tailwind CSS · Local-first with optional `gstinapi.in` integration.
