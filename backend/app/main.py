from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .assistant import answer_assistant
from .engine import compute_gstr3b_settlement, reconcile_purchases, validate_sales_invoices
from .gstin_utils import lookup_gstin_details
from .models import AssistantChatRequest, AutopilotRequest
from .sample_data import get_demo_payload

load_dotenv()

app = FastAPI(title="MSME GST Autopilot API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health")
def health():
    return {"status": "ok"}


@app.get("/api/v1/gstin/{gstin}")
async def verify_gstin(gstin: str):
    return await lookup_gstin_details(gstin)


@app.get("/api/v1/gst/demo-payload")
def demo_payload():
    return get_demo_payload()


@app.post("/api/v1/gst/run-autopilot")
def run_autopilot(payload: AutopilotRequest):
    sales_audit = validate_sales_invoices(payload.business_gstin, payload.sales_invoices)
    recon = reconcile_purchases(payload.purchase_books, payload.gstr_2b_records)

    claimable_rows = recon["matched"] + recon["mismatched"]
    settlement = compute_gstr3b_settlement(
        payload.sales_invoices,
        claimable_rows,
        payload.opening_itc_balance,
    )

    at_risk_itc = round(
        sum(x["at_risk_itc"] for x in recon["missing_in_2b"])
        + sum(max(0.0, x["variance"]) for x in recon["mismatched"]),
        2,
    )

    return {
        "business_name": payload.business_name,
        "business_gstin": payload.business_gstin,
        "return_period": payload.return_period,
        "at_risk_itc": at_risk_itc,
        "sales_audit": {k: v for k, v in sales_audit.items() if k != "valid_invoices"},
        "reconciliation": recon,
        "gstr3b_summary": settlement,
    }


@app.post("/api/v1/assistant/chat")
async def assistant_chat(payload: AssistantChatRequest):
    return await answer_assistant(payload.question, payload.language)
