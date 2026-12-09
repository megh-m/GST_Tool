# Oolka MSME GST Agent — Discovery, Prioritisation & Prototype

## Assignment focus

Small businesses experience GST as a recurring invoice-tracking and tax-flow problem. The job is to keep buyer and supplier invoices aligned with portal records, understand how tax moves through the returns, resolve exceptions, and only then file. The prototype proposes an Oolka GST desk that does the matching, preparation, and follow-up work inside an Oolka-style business finance experience, with the owner in control of external actions.

> **Confidential research handling:** The interviews were conducted with partners of the user's current company and are confidential/privileged. This shared project does not include identities, raw notes, direct interview quotes, meeting recordings, or recording links. The framing below is a high-level, non-attributed synthesis from the user. Add only aggregated or anonymized evidence the user is authorized to disclose. Do not upload privileged research to Figma, GitHub, or an AI provider.

## 1. Discover — evidence and limits

### High-level signal

The central problem framing is that GST feels complicated because owners must track every supplier and buyer invoice and understand how tax flows through the returns. Filing is the visible end point; the difficult work is gathering, matching, correcting, following up, and understanding what the numbers mean.

This is a qualitative signal, not a quantified market-size claim. No participant is attributed and no direct quote is presented as an interview quote. Shared artifacts should state that source material is confidential rather than exposing recordings.

### Safe evidence to include, if permitted

| Evidence | Safe handling |
| --- | --- |
| Number/type of conversations | Include only an approved aggregate count |
| Pain themes | Paraphrase patterns across conversations; remove details that could identify an owner or business |
| Quotes | Omit unless there is explicit permission for an anonymized quote |
| Recordings | Keep confidential recording links out of the shared deck; explain the restriction |
| Frequency and severity | Mark qualitative until a permissioned sample supports a count |

To strengthen the evidence independently, interview a separate, permissioned MSME cohort. Ask owners to walk through their last return cycle, show redacted artifacts, describe the last mismatch and its consequence, and identify which steps they had to take themselves. Ask consent before recording or sharing. Do not collect GSTINs, invoice copies, bank data, or partner-confidential information for this exercise.

## 2. Prioritise — two problems Oolka can own

Oolka publicly describes an AI relationship-manager pattern that analyses financial records, drafts disputes, follows up with counterparties, and supports bill tracking and payments. The GST desk below is a proposed adjacent capability; it is not presented as a live Oolka feature today.

### A. Supplier invoice mismatches strand input tax credit

**Owner problem:** Purchase books and supplier-filed GSTR-2B entries do not line up. Someone must compare invoices, determine why each record is missing or different, contact the supplier, then check whether a correction appears later.

**Why it matters:** It repeats every filing cycle and across many suppliers, consumes owner/accountant time, and can delay credit. The workflow is structured: compare records, explain an exception, prepare a request, follow up, and monitor resolution.

**Why an Oolka agent fits:** The core action is follow-through, not another dashboard. It resembles Oolka's public dispute flow: detect a problem, draft a case, contact the counterparty with user approval, and keep tracking until resolution.

### B. Buyer invoice errors make tax flow hard to trust

**Owner problem:** Owners track each buyer invoice, validate GSTIN and place of supply, apply the correct IGST versus CGST/SGST treatment, and understand how output tax, eligible ITC, and cash due connect across GSTR-1, GSTR-2B, and GSTR-3B.

**Why it matters:** One wrong classification can cascade into a correction, a delayed filing, or a cash figure the owner cannot explain. They need totals traceable to invoices in plain language.

**Why an Oolka agent fits:** It can validate, map, recalculate, prepare a corrected return summary, and explain the trail. The owner approves material edits and filing; ambiguous tax treatment can go to their accountant.

### Qualitative prioritisation

| Problem | Pain | Repeat pattern | Agent can do the work | Oolka fit | Human checkpoint |
| --- | --- | --- | --- | --- | --- |
| Supplier mismatches and follow-up | High: credit can be delayed | Filing cycles and supplier corrections | Match, classify, draft, remind, recheck | High: follows Oolka's dispute-and-follow-up pattern | Approve messages and credit treatment |
| Buyer invoice and tax-flow errors | High: issues cascade into filing/cash | Each invoice and return period | Validate, map tax heads, recalculate, prepare summary | High as a proposed Oolka business-finance workflow | Approve corrections and final filing |

No prevalence percentages, savings estimates, or participant counts are claimed until validated in shareable research.

## 3. Solve — end-to-end agent journeys

### A. Close supplier-side gaps

1. **Trigger:** The owner imports purchase records and the current GSTR-2B for a return period.
2. **Oolka agent:** Reads the documents; normalizes invoice numbers; matches GSTIN, date, taxable value, and tax; groups clean matches; explains missing and amount-difference cases; drafts a supplier request; schedules a reminder; checks a later portal refresh for the correction.
3. **Human step:** The owner reviews the exception and approves each message. The owner/accountant confirms whether credit is claimable and approves filing.
4. **Outcome:** Fewer manual comparisons, a visible follow-up trail, and a clear view of ITC resolved versus still at risk.

### B. Make buyer-side tax flow understandable

1. **Trigger:** The owner imports or connects sales invoices for the period.
2. **Oolka agent:** Validates buyer GSTIN, place of supply, tax-head consistency, and completeness; flags exceptions; proposes a correction with its reason; maps clean invoices into outward tax totals; reconciles output liability, available ITC, and estimated cash due; prepares a readable filing summary.
3. **Human step:** The owner reviews and applies changes, asks an accountant about ambiguous cases, then explicitly approves any final filing action.
4. **Outcome:** Every total traces to invoices; the owner sees what changed, why, and what remains to review.

## Prototype — proposed GST desk inside Oolka

The working prototype adds an **Oolka Business · GST desk** to the existing GST Autopilot workspace. It follows the Oolka pattern of an agent doing the legwork, showing its result plainly, then pausing for approval before an external action. The agent cards lead to purchase reconciliation and sales pre-flight. Supplier messages open as drafts; sales corrections rerun the tax calculation. A bilingual English/Hindi guide explains the workflow. All sample records are synthetic demo data.

### What is represented now

- Purchase matching, exception detection, at-risk ITC calculation, and supplier-message draft.
- Sales invoice checks and deterministic tax-head correction with recalculated totals.
- A plain-language action queue for the two problems.
- English/Hindi interface controls and an optional server-side LLM guide with a built-in fallback.
- User checkpoints before supplier messages or filing claims.

### Production work still needed

Secure document import and consent; authorized GSTN/data connections; durable case and reminder history; access controls and audit logs; policy-reviewed GST rules; reliable filing integration; and explicit approvals. The local demo does not connect to GSTN or send messages automatically.

## Proposed deck flow

1. **What owners struggle with:** The repeating work is invoice tracking and understanding tax flow. Note the confidential research constraint; include no recordings or identifying details.
2. **Two problems to solve:** Supplier-side ITC exceptions and buyer-side invoice/tax-flow errors, with the agentic fit and human checkpoint for each.
3. **Why Oolka:** Its public product pattern already reads financial records, drafts disputes, follows up, and supports bill management. The GST desk is a proposed extension, not a current feature.
4. **Prototype walkthrough:** Import → match → follow up supplier; import buyer invoices → validate tax flow → review correction → prepare filing summary.
5. **How we would measure:** Time to reconcile, exception closure rate, supplier response time, preventable sales errors, owner approval rate, and invoice-to-return traceability. Set targets only after baseline measurement.

## Sources consulted

- Oolka product overview: https://oolka.in/
- Oolka app feature listing: https://play.google.com/store/apps/details?id=app.oolka.com
- Oolka disclosure: products not live in the app should not be treated as currently available: https://oolka.in/financial-services-disclosures
- Cloudflare Workers AI Gemma model: https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- Cloudflare pricing and data handling: https://developers.cloudflare.com/workers-ai/platform/pricing/ and https://developers.cloudflare.com/workers-ai/platform/data-usage/
