from typing import Dict, List, Literal
from pydantic import BaseModel, Field


class Invoice(BaseModel):
    invoice_no: str
    invoice_date: str
    party_gstin: str
    party_name: str
    place_of_supply_state_code: str
    taxable_value: float
    igst: float = 0.0
    cgst: float = 0.0
    sgst: float = 0.0
    hsn_code: str
    is_blocked_credit: bool = False  # Section 17(5) blocked credit flag

    @property
    def total_tax(self) -> float:
        return round(self.igst + self.cgst + self.sgst, 2)


class AutopilotRequest(BaseModel):
    business_gstin: str
    business_name: str
    return_period: str
    sales_invoices: List[Invoice]
    purchase_books: List[Invoice]
    gstr_2b_records: List[Invoice]
    opening_itc_balance: Dict[str, float] = Field(
        default_factory=lambda: {"igst": 0.0, "cgst": 0.0, "sgst": 0.0}
    )


class AssistantChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=800)
    language: Literal["en", "hi"] = "en"
