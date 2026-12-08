import re
from typing import Dict, List
from .gstin_utils import verify_gstin_checksum
from .models import Invoice


def normalize_invoice_no(inv_no: str) -> str:
    """Strips separators and leading zeros on numeric segments for fuzzy matching."""
    tokens = [tok for tok in re.split(r"[^A-Z0-9]+", inv_no.upper()) if tok]
    normalized_tokens = [tok.lstrip("0") or "0" if tok.isdigit() else tok for tok in tokens]
    return "".join(normalized_tokens).lstrip("0")


def validate_sales_invoices(business_gstin: str, invoices: List[Invoice]) -> dict:
    home_state = business_gstin[:2]
    valid, errors = [], []

    for inv in invoices:
        inv_errors = []
        if not verify_gstin_checksum(inv.party_gstin):
            inv_errors.append(f"Invalid Buyer GSTIN checksum: {inv.party_gstin}")

        is_interstate = inv.place_of_supply_state_code != home_state
        if is_interstate and (inv.cgst > 0 or inv.sgst > 0):
            inv_errors.append(
                f"Interstate supply (POS: {inv.place_of_supply_state_code}) cannot charge CGST/SGST; must convert to IGST."
            )
        if not is_interstate and inv.igst > 0:
            inv_errors.append(
                f"Intrastate supply (POS: {inv.place_of_supply_state_code}) cannot charge IGST; must split into CGST + SGST."
            )
        if not is_interstate and round(inv.cgst, 2) != round(inv.sgst, 2):
            inv_errors.append("CGST and SGST amounts must be equal.")

        if inv_errors:
            errors.append({
                "invoice_no": inv.invoice_no,
                "party_name": inv.party_name,
                "party_gstin": inv.party_gstin,
                "pos_state": inv.place_of_supply_state_code,
                "tax_amount": inv.total_tax,
                "issues": inv_errors,
            })
        else:
            valid.append(inv)

    return {
        "valid_count": len(valid),
        "error_count": len(errors),
        "errors": errors,
        "valid_invoices": valid,
    }


def reconcile_purchases(books: List[Invoice], gstr2b: List[Invoice], tolerance: float = 2.0) -> dict:
    matched, mismatched, missing_in_2b, missing_in_books = [], [], [], []

    gstr2b_index = {
        (rec.party_gstin, normalize_invoice_no(rec.invoice_no)): rec
        for rec in gstr2b
    }
    matched_keys = set()

    for b_inv in books:
        key = (b_inv.party_gstin, normalize_invoice_no(b_inv.invoice_no))
        if key in gstr2b_index:
            matched_keys.add(key)
            g_inv = gstr2b_index[key]
            tax_diff = round(b_inv.total_tax - g_inv.total_tax, 2)
            is_fuzzy = b_inv.invoice_no.strip().upper() != g_inv.invoice_no.strip().upper()

            if abs(tax_diff) <= tolerance:
                matched.append({
                    "invoice_no": b_inv.invoice_no,
                    "portal_invoice_no": g_inv.invoice_no,
                    "is_fuzzy_match": is_fuzzy,
                    "supplier": b_inv.party_name,
                    "gstin": b_inv.party_gstin,
                    "books_tax": b_inv.total_tax,
                    "portal_tax": g_inv.total_tax,
                    "eligible_itc": 0.0 if b_inv.is_blocked_credit else g_inv.total_tax,
                    "igst": 0.0 if b_inv.is_blocked_credit else g_inv.igst,
                    "cgst": 0.0 if b_inv.is_blocked_credit else g_inv.cgst,
                    "sgst": 0.0 if b_inv.is_blocked_credit else g_inv.sgst,
                    "status": "BLOCKED_SEC_17_5" if b_inv.is_blocked_credit else "MATCHED",
                })
            else:
                # Claim lower of books vs 2B safely while flagging variance
                if b_inv.is_blocked_credit:
                    claim_igst = claim_cgst = claim_sgst = claim_total = 0.0
                elif b_inv.total_tax < g_inv.total_tax:
                    claim_igst, claim_cgst, claim_sgst = b_inv.igst, b_inv.cgst, b_inv.sgst
                    claim_total = b_inv.total_tax
                else:
                    claim_igst, claim_cgst, claim_sgst = g_inv.igst, g_inv.cgst, g_inv.sgst
                    claim_total = g_inv.total_tax

                mismatched.append({
                    "invoice_no": b_inv.invoice_no,
                    "portal_invoice_no": g_inv.invoice_no,
                    "is_fuzzy_match": is_fuzzy,
                    "supplier": b_inv.party_name,
                    "gstin": b_inv.party_gstin,
                    "books_tax": b_inv.total_tax,
                    "portal_tax": g_inv.total_tax,
                    "variance": tax_diff,
                    "eligible_itc": round(claim_total, 2),
                    "igst": round(claim_igst, 2),
                    "cgst": round(claim_cgst, 2),
                    "sgst": round(claim_sgst, 2),
                    "status": "AMOUNT_MISMATCH",
                })
        else:
            missing_in_2b.append({
                "invoice_no": b_inv.invoice_no,
                "supplier": b_inv.party_name,
                "gstin": b_inv.party_gstin,
                "books_tax": b_inv.total_tax,
                "portal_tax": 0.0,
                "at_risk_itc": b_inv.total_tax,
                "status": "MISSING_IN_2B",
            })

    for key, g_inv in gstr2b_index.items():
        if key not in matched_keys:
            missing_in_books.append({
                "invoice_no": g_inv.invoice_no,
                "supplier": g_inv.party_name,
                "gstin": g_inv.party_gstin,
                "books_tax": 0.0,
                "portal_tax": g_inv.total_tax,
                "status": "MISSING_IN_BOOKS",
            })

    return {
        "matched": matched,
        "mismatched": mismatched,
        "missing_in_2b": missing_in_2b,
        "missing_in_books": missing_in_books,
    }


def compute_gstr3b_settlement(sales: List[Invoice], claimable_rows: List[dict], opening_itc: Dict[str, float]) -> dict:
    """Applies GST Section 49A/49B ITC utilization rules."""
    out_igst = round(sum(i.igst for i in sales), 2)
    out_cgst = round(sum(i.cgst for i in sales), 2)
    out_sgst = round(sum(i.sgst for i in sales), 2)

    avail_igst = round(opening_itc.get("igst", 0.0) + sum(i.get("igst", 0.0) for i in claimable_rows), 2)
    avail_cgst = round(opening_itc.get("cgst", 0.0) + sum(i.get("cgst", 0.0) for i in claimable_rows), 2)
    avail_sgst = round(opening_itc.get("sgst", 0.0) + sum(i.get("sgst", 0.0) for i in claimable_rows), 2)

    # 1. Exhaust IGST ITC first (IGST -> CGST -> SGST)
    igst_for_igst = min(avail_igst, out_igst)
    rem_out_igst = round(out_igst - igst_for_igst, 2)
    rem_avail_igst = round(avail_igst - igst_for_igst, 2)

    igst_for_cgst = min(rem_avail_igst, out_cgst)
    rem_out_cgst = round(out_cgst - igst_for_cgst, 2)
    rem_avail_igst = round(rem_avail_igst - igst_for_cgst, 2)

    igst_for_sgst = min(rem_avail_igst, out_sgst)
    rem_out_sgst = round(out_sgst - igst_for_sgst, 2)
    rem_avail_igst = round(rem_avail_igst - igst_for_sgst, 2)

    # 2. CGST ITC offsets CGST only
    cgst_used = min(avail_cgst, rem_out_cgst)
    cash_cgst = round(rem_out_cgst - cgst_used, 2)
    closing_cgst = round(avail_cgst - cgst_used, 2)

    # 3. SGST ITC offsets SGST only
    sgst_used = min(avail_sgst, rem_out_sgst)
    cash_sgst = round(rem_out_sgst - sgst_used, 2)
    closing_sgst = round(avail_sgst - sgst_used, 2)

    return {
        "output_liability": {
            "igst": out_igst,
            "cgst": out_cgst,
            "sgst": out_sgst,
            "total": round(out_igst + out_cgst + out_sgst, 2),
        },
        "eligible_itc": {
            "igst": avail_igst,
            "cgst": avail_cgst,
            "sgst": avail_sgst,
            "total": round(avail_igst + avail_cgst + avail_sgst, 2),
        },
        "net_cash_payable": {
            "igst": rem_out_igst,
            "cgst": cash_cgst,
            "sgst": cash_sgst,
            "total": round(rem_out_igst + cash_cgst + cash_sgst, 2),
        },
        "closing_itc_carryforward": {
            "igst": rem_avail_igst,
            "cgst": closing_cgst,
            "sgst": closing_sgst,
        },
    }
