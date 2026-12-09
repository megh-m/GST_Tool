import os
import re
import httpx

DEFAULT_MODEL = "@cf/google/gemma-4-26b-a4b-it"

GUIDE = {
    "en": "I can guide you through Purchases, Sales checks, GSTIN format checks and the Tax summary. This demo does not file returns with GSTN. What would you like to find?",
    "hi": "मैं खरीदारी, बिक्री जाँच, GSTIN फ़ॉर्मैट जाँच और टैक्स सारांश का उपयोग समझा सकता हूँ। यह डेमो GSTN पर रिटर्न दाख़िल नहीं करता। आप क्या जानना चाहते हैं?",
}

SYSTEM_PROMPT = {
    "en": "You are the friendly guide inside the MSME GST Autopilot demo. Explain where to find Purchases, Sales checks, GSTIN format verification, Tax summary, and the demo filing control. Keep answers brief and plain. This is a UI demo: never claim a filing was transmitted to GSTN or that any data is live. Do not provide tax/legal advice or guarantee eligibility. For compliance decisions, suggest asking a qualified tax professional. Do not ask for private business data.",
    "hi": "आप MSME GST Autopilot डेमो के सहायक हैं। खरीदारी, बिक्री जाँच, GSTIN फ़ॉर्मैट जाँच, टैक्स सारांश और डेमो फ़ाइलिंग बटन कहाँ हैं, यह सरल और संक्षेप में समझाएँ। यह केवल UI डेमो है; यह न कहें कि कोई रिटर्न GSTN को भेजा गया या डेटा लाइव है। टैक्स/कानूनी सलाह या पात्रता की गारंटी न दें। अनुपालन के निर्णय के लिए योग्य टैक्स विशेषज्ञ से बात करने को कहें। निजी व्यावसायिक जानकारी न माँगें। हिंदी में जवाब दें।",
}

PII_PATTERNS = [
    re.compile(r"\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b", re.I),
    re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b", re.I),
    re.compile(r"(?<!\d)(?:\+?91[- ]?)?[6-9]\d{9}(?!\d)"),
]

def redact_private_identifiers(text: str) -> str:
    for pattern in PII_PATTERNS:
        text = pattern.sub("[redacted]", text)
    return text

async def answer_assistant(question: str, language: str) -> dict:
    safe_question = redact_private_identifiers(question.strip())
    account_id = os.getenv("CF_ACCOUNT_ID")
    api_token = os.getenv("CF_API_TOKEN")
    if not account_id or not api_token:
        return {"answer": GUIDE[language], "provider": "built-in-guide"}

    model = os.getenv("CF_AI_MODEL", DEFAULT_MODEL)
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}"
    body = {"messages": [
        {"role": "system", "content": SYSTEM_PROMPT[language]},
        {"role": "user", "content": safe_question},
    ], "max_tokens": 220, "temperature": 0.3}
    async with httpx.AsyncClient(timeout=25) as client:
        response = await client.post(url, headers={"Authorization": f"Bearer {api_token}"}, json=body)
        response.raise_for_status()
        data = response.json()
    result = data.get("result", {})
    answer = result.get("response") or result.get("choices", [{}])[0].get("message", {}).get("content")
    if not answer:
        return {"answer": GUIDE[language], "provider": "built-in-guide"}
    return {"answer": answer, "provider": "cloudflare-workers-ai"}
