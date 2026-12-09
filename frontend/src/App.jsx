import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeCheck,
  Bot,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  IndianRupee,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));


const COPY = {
  en: {
    reset: "Reset demo", checksPassed: "All checks passed", issue: "issue", issues: "issues", toFix: "to fix",
    filing: "Review & file returns", filingBusy: "Verifying EVC...", filed: "Filed • ARN",
    checkGstin: "Check a GSTIN", gstinPlaceholder: "Enter 15-char GSTIN", verify: "Verify", sampleGstin: "Try sample GSTIN",
    taxSales: "Tax on sales", creditAvailable: "Credit available", creditCheck: "Credit to check", cashDue: "Cash due",
    purchases: "Purchases", salesChecks: "Sales checks", taxSummary: "Tax summary", updating: "Updating totals…",
    invoice: "Invoice #", supplier: "Supplier & GSTIN", booksTax: "Books Tax", portal: "GST portal", eligible: "Eligible credit", status: "Status", action: "Action",
    messageSupplier: "Message supplier", variance: "Variance:", noRows: "No reconciliation records loaded.",
    salesTax: "Tax on sales", availableCredit: "Tax credit available", carried: "Credit carried forward",
    assistant: "Autopilot guide", assistantIntro: "Ask how to use this demo. Avoid sharing GSTINs, invoice, or bank details.",
    ask: "Ask a question…", send: "Send", assistantFallback: "I can guide you through Purchases, Sales checks, GSTIN format checks and the Tax summary. This demo does not file returns with GSTN. What would you like to find?",
    quickPurchases: "What does ‘Missing from 2B’ mean?", quickSales: "How do I fix a sales issue?", quickCash: "How is cash due calculated?",
    assistantError: "I couldn't reach the guide. Please try again.", language: "हिंदी",
  },
  hi: {
    reset: "डेमो रीसेट करें", checksPassed: "सभी जाँच पूरी", issue: "समस्या", issues: "समस्याएँ", toFix: "ठीक करें",
    filing: "रिटर्न की समीक्षा करें", filingBusy: "EVC जाँच रहे हैं...", filed: "दाख़िल • ARN",
    checkGstin: "GSTIN जाँचें", gstinPlaceholder: "15 अक्षरों का GSTIN डालें", verify: "जाँचें", sampleGstin: "नमूना GSTIN देखें",
    taxSales: "बिक्री पर टैक्स", creditAvailable: "उपलब्ध क्रेडिट", creditCheck: "जाँचने योग्य क्रेडिट", cashDue: "देय नकद राशि",
    purchases: "खरीदारी", salesChecks: "बिक्री जाँच", taxSummary: "टैक्स सारांश", updating: "कुल राशि अपडेट हो रही है…",
    invoice: "इनवॉइस #", supplier: "सप्लायर और GSTIN", booksTax: "बुक्स का टैक्स", portal: "GST पोर्टल", eligible: "योग्य क्रेडिट", status: "स्थिति", action: "कार्रवाई",
    messageSupplier: "सप्लायर को संदेश", variance: "अंतर:", noRows: "मिलान का कोई रिकॉर्ड लोड नहीं हुआ।",
    salesTax: "बिक्री पर टैक्स", availableCredit: "उपलब्ध टैक्स क्रेडिट", carried: "आगे ले जाया गया क्रेडिट",
    assistant: "ऑटोपायलट गाइड", assistantIntro: "इस डेमो का उपयोग पूछें। GSTIN, इनवॉइस या बैंक विवरण साझा न करें।",
    ask: "अपना सवाल लिखें…", send: "भेजें", assistantFallback: "मैं खरीदारी, बिक्री जाँच, GSTIN फ़ॉर्मैट जाँच और टैक्स सारांश का उपयोग समझा सकता हूँ। यह डेमो GSTN पर रिटर्न दाख़िल नहीं करता। आप क्या जानना चाहते हैं?",
    quickPurchases: "‘2B में नहीं’ का क्या अर्थ है?", quickSales: "बिक्री की समस्या कैसे ठीक करूँ?", quickCash: "देय नकद राशि कैसे निकली?",
    assistantError: "गाइड से संपर्क नहीं हो पाया। फिर कोशिश करें।", language: "English",
  },
};
const STATUS_LABELS = {
  MATCHED: ["Matched", "मिलान हुआ"], AMOUNT_MISMATCH: ["Amount differs", "राशि में अंतर"],
  MISSING_IN_2B: ["Missing from 2B", "2B में नहीं"], BLOCKED_SEC_17_5: ["Not claimable", "क्लेम नहीं कर सकते"],
  MISSING_IN_BOOKS: ["Missing from books", "बुक्स में नहीं"],
};

const STATUS_BADGE_MAP = {
  MATCHED: {
    label: STATUS_LABELS.MATCHED[0],
    classes: "bg-slate-50 text-slate-700 border-slate-200",
  },
  AMOUNT_MISMATCH: {
    label: STATUS_LABELS.AMOUNT_MISMATCH[0],
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  MISSING_IN_2B: {
    label: STATUS_LABELS.MISSING_IN_2B[0],
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
  BLOCKED_SEC_17_5: {
    label: STATUS_LABELS.BLOCKED_SEC_17_5[0],
    classes: "bg-slate-100 text-slate-700 border-slate-300",
  },
  MISSING_IN_BOOKS: {
    label: STATUS_LABELS.MISSING_IN_BOOKS[0],
    classes: "bg-slate-50 text-slate-700 border-slate-200",
  },
};

export default function App() {
  const [payload, setPayload] = useState(null);
  const [autopilotResult, setAutopilotResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [activeTab, setActiveTab] = useState("recon");
  const [language, setLanguage] = useState("en");
  const t = (key) => COPY[language][key] || COPY.en[key] || key;
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState([]);

  // GSTIN quick-verifier state
  const [gstinInput, setGstinInput] = useState("00AAAAA0000A1ZT");
  const [gstinResult, setGstinResult] = useState(null);
  const [verifyingGstin, setVerifyingGstin] = useState(false);

  // WhatsApp nudge modal state
  const [nudgeModal, setNudgeModal] = useState(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  // EVC Filing receipt state
  const [filingInProgress, setFilingInProgress] = useState(false);
  const [arnReceipt, setArnReceipt] = useState(null);

  const runAutopilot = async (requestPayload) => {
    setRecomputing(true);
    setApiError("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/gst/run-autopilot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload),
      });
      if (!res.ok) {
        throw new Error(`Backend responded with HTTP ${res.status}`);
      }
      const data = await res.json();
      setAutopilotResult(data);
    } catch (err) {
      setApiError(
        `Could not reach backend at ${API_BASE}. Make sure FastAPI is running on port 8000.`
      );
    } finally {
      setRecomputing(false);
    }
  };

  const loadDemo = async () => {
    setLoading(true);
    setApiError("");
    setArnReceipt(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/gst/demo-payload`);
      if (!res.ok) {
        throw new Error(`Failed to fetch demo payload (${res.status})`);
      }
      const demo = await res.json();
      setPayload(demo);
      await runAutopilot(demo);
    } catch (err) {
      setApiError(
        `Unable to connect to FastAPI backend at ${API_BASE}. Start the backend server and click Reload Demo.`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDemo();
  }, []);

  const handleVerifyGstin = async (overrideGstin) => {
    const target = (overrideGstin ?? gstinInput).trim().toUpperCase();
    if (!target) return;
    setGstinInput(target);
    setVerifyingGstin(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/gstin/${encodeURIComponent(target)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setGstinResult(data);
    } catch (err) {
      setGstinResult({
        gstin: target,
        valid: false,
        source: "CONNECTION_ERROR",
        state_code: target.slice(0, 2),
        state_name: "Backend unreachable",
        status: "Could not reach /api/v1/gstin endpoint",
      });
    } finally {
      setVerifyingGstin(false);
    }
  };

  const handleAutoFixTaxHead = async (invoiceNo) => {
    if (!payload) return;
    const homeState = payload.business_gstin.slice(0, 2);
    const updatedSales = payload.sales_invoices.map((inv) => {
      if (inv.invoice_no !== invoiceNo) return inv;
      const isInterstate = inv.place_of_supply_state_code !== homeState;
      const totalTax = Number((inv.igst + inv.cgst + inv.sgst).toFixed(2));
      if (isInterstate) {
        return { ...inv, igst: totalTax, cgst: 0, sgst: 0 };
      }
      const half = Number((totalTax / 2).toFixed(2));
      return {
        ...inv,
        igst: 0,
        cgst: half,
        sgst: Number((totalTax - half).toFixed(2)),
      };
    });

    const updatedPayload = { ...payload, sales_invoices: updatedSales };
    setPayload(updatedPayload);
    await runAutopilot(updatedPayload);
  };


  const submitAssistant = async (question) => {
    const cleanQuestion = String(question || "").trim();
    if (!cleanQuestion || assistantBusy) return;
    setAssistantQuestion("");
    setAssistantMessages(messages => [...messages, { role: "user", content: cleanQuestion }]);
    setAssistantBusy(true);
    try {
      const response = await fetch(`${API_BASE}/api/v1/assistant/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: cleanQuestion, language }) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setAssistantMessages(messages => [...messages, { role: "assistant", content: data.answer }]);
    } catch {
      setAssistantMessages(messages => [...messages, { role: "assistant", content: t("assistantError") }]);
    } finally { setAssistantBusy(false); }
  };

  const handleFileEvc = () => {
    if (!autopilotResult || autopilotResult.sales_audit.error_count > 0) return;
    setFilingInProgress(true);
    setTimeout(() => {
      setFilingInProgress(false);
      setArnReceipt({
        arn: "AA291126048192K",
        filedAt: new Date().toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
        period: autopilotResult.return_period,
        netCashPaid: autopilotResult.gstr3b_summary.net_cash_payable.total,
      });
    }, 650);
  };

  const openWhatsAppNudge = (row) => {
    const blockedAmount =
      row.status === "MISSING_IN_2B"
        ? row.at_risk_itc
        : Math.max(0, Number(row.variance || 0));
    const message = [
      `Hi ${row.supplier} team,`,
      `This is ${autopilotResult?.business_name} (${autopilotResult?.business_gstin}).`,
      `While reconciling GSTR-2B for ${autopilotResult?.return_period}, invoice *${row.invoice_no}* shows status *${row.status.replaceAll("_", " ")}*.`,
      `${t("creditCheck")}: *${formatINR(blockedAmount)}*.`,
      `Could you please upload/amend this invoice in your GSTR-1 at the earliest so our ITC is unlocked? Thank you!`,
    ].join("\n\n");

    setCopiedMsg(false);
    setNudgeModal({
      row,
      blockedAmount,
      message,
      waUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
    });
  };

  const reconRows = useMemo(() => {
    if (!autopilotResult?.reconciliation) return [];
    const r = autopilotResult.reconciliation;
    return [
      ...r.missing_in_2b,
      ...r.mismatched,
      ...r.matched,
      ...r.missing_in_books,
    ];
  }, [autopilotResult]);

  const nonCompliantCount = useMemo(() => {
    if (!autopilotResult?.reconciliation) return 0;
    const r = autopilotResult.reconciliation;
    const blockedSec17 = r.matched.filter((x) => x.status === "BLOCKED_SEC_17_5").length;
    return r.missing_in_2b.length + r.mismatched.length + blockedSec17;
  }, [autopilotResult]);

  const salesErrorMap = useMemo(() => {
    const map = {};
    for (const err of autopilotResult?.sales_audit?.errors || []) {
      map[err.invoice_no] = err;
    }
    return map;
  }, [autopilotResult]);

  const errorCount = autopilotResult?.sales_audit?.error_count ?? 0;
  const gstr3b = autopilotResult?.gstr3b_summary;

  return (
    <div lang={language} className="autopilot-app min-h-screen bg-white text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  GST Autopilot
                </h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">{language === "hi" ? "GST डेस्क" : "Business · GST desk"}</span>
                <span className="text-xs text-slate-500">{autopilotResult?.return_period || "Loading..."}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700">
                  {autopilotResult?.business_name || "Connecting to FastAPI..."}
                </span>
                {autopilotResult?.business_gstin && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                    {autopilotResult.business_gstin}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => setLanguage(language === "en" ? "hi" : "en")} className="rounded-md px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100" aria-label="Change language">{t("language")}</button>
            <button
              type="button"
              onClick={loadDemo}
              disabled={loading || recomputing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {t("reset")}
            </button>

            {errorCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                <ShieldAlert className="h-4 w-4" />
                {errorCount} {t(errorCount === 1 ? "issue" : "issues")} {t("toFix")}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                {t("checksPassed")}
              </span>
            )}

            <button
              type="button"
              onClick={handleFileEvc}
              disabled={loading || recomputing || errorCount > 0 || Boolean(arnReceipt)}
              title={
                errorCount > 0
                  ? "Resolve all outward sales pre-flight errors first"
                  : "Approve & file GSTR-1 and GSTR-3B via EVC"
              }
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition ${
                arnReceipt
                  ? "bg-emerald-600 text-white cursor-default"
                  : errorCount > 0
                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              {filingInProgress ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("filingBusy")}
                </>
              ) : arnReceipt ? (
                <>
                  <BadgeCheck className="h-4 w-4" />
                  Filed • ARN {arnReceipt.arn}
                </>
              ) : (
                <>
                  <FileCheck2 className="h-4 w-4" />
                  {t("filing")}
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Error Banner */}
        {apiError && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Could not load GST data</p>
                <p className="mt-0.5 text-xs text-rose-700">{apiError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadDemo}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* EVC ARN Filing Receipt Banner */}
        {arnReceipt && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-emerald-600 p-2 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-emerald-950">
                  Returns filed in the EVC demo
                </h2>
                <p className="mt-0.5 text-xs text-emerald-800">
                  GSTN Acknowledgement Reference Number (ARN):{" "}
                  <span className="rounded bg-white px-2 py-0.5 font-mono font-bold text-emerald-900 border border-emerald-200">
                    {arnReceipt.arn}
                  </span>{" "}
                  • Period: {arnReceipt.period} • Net Cash Settled:{" "}
                  <span className="font-semibold">{formatINR(arnReceipt.netCashPaid)}</span> •{" "}
                  {arnReceipt.filedAt}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* {t("checkGstin")} Bar */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <Search className="h-4 w-4 text-indigo-600" />
                {t("checkGstin")}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={15}
                  value={gstinInput}
                  onChange={(e) => setGstinInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleVerifyGstin()}
                  placeholder={t("gstinPlaceholder")}
                  className="w-52 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => handleVerifyGstin()}
                  disabled={verifyingGstin}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {verifyingGstin && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t("verify")}
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleVerifyGstin("00AAAAA0000A1ZT")}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                {t("sampleGstin")}
              </button>
            </div>

            {gstinResult && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                    gstinResult.valid
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {gstinResult.valid ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {gstinResult.valid ? "VALID" : "INVALID"}
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {gstinResult.gstin}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-700">
                  {gstinResult.state_name} ({gstinResult.state_code || "--"})
                </span>
                {gstinResult.details?.data && (
                  <>
                    <span className="text-slate-400">•</span>
                    <span className="font-medium text-slate-800">
                      {gstinResult.details.data.trade_name || gstinResult.details.data.legal_name}
                    </span>
                    {gstinResult.details.data.status && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                        {gstinResult.details.data.status}
                      </span>
                    )}
                  </>
                )}
                <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 border border-indigo-100">
                  {gstinResult.source === "LIVE_GSTIN_API" ? "Live check" : "Format check"}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* 4 First-Principles Financial Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t("taxSales")}
              </span>
              <IndianRupee className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {gstr3b ? formatINR(gstr3b.output_liability.total) : "—"}
            </p>
            {gstr3b && (
              <p className="mt-2 text-xs text-slate-500">
                IGST {formatINR(gstr3b.output_liability.igst)} • CGST/SGST{" "}
                {formatINR(gstr3b.output_liability.cgst + gstr3b.output_liability.sgst)}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t("creditAvailable")}
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700">
              {gstr3b ? formatINR(gstr3b.eligible_itc.total) : "—"}
            </p>
            {gstr3b && (
              <p className="mt-2 text-xs text-slate-500">
                Includes opening balance and matched purchase credit
              </p>
            )}
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                {t("creditCheck")}
              </span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-amber-900">
              {autopilotResult ? formatINR(autopilotResult.at_risk_itc) : "—"}
            </p>
            <p className="mt-2 text-xs font-medium text-amber-800">
              {nonCompliantCount} supplier {nonCompliantCount === 1 ? "invoice needs" : "invoices need"} attention
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-800">
                {t("cashDue")}
              </span>
              <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-indigo-950">
              {gstr3b ? formatINR(gstr3b.net_cash_payable.total) : "—"}
            </p>
            <p className="mt-2 text-xs text-indigo-700">
              After applying available tax credit
            </p>
          </div>
        </section>

        <section className="agent-queue rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{language === "hi" ? "Oolka GST एजेंट" : "Oolka GST agent"}</p><h2 className="mt-1 text-base font-semibold text-slate-900">{language === "hi" ? "इनवॉइस से टैक्स तक, बाकी काम ऑटोपायलट संभाले" : "From invoice to tax, let Autopilot handle the busywork"}</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{language === "hi" ? "आपकी मंज़ूरी के साथ" : "You stay in control"}</span></div>
          <div className="grid gap-3 lg:grid-cols-2">
            <article className="rounded-lg bg-slate-50 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-slate-900">{language === "hi" ? "सप्लायर इनवॉइस और ITC" : "Supplier invoices and ITC"}</h3><p className="mt-1 text-xs leading-relaxed text-slate-600">{language === "hi" ? `${nonCompliantCount} इनवॉइस जाँच के लिए। एजेंट बुक्स को GSTR-2B से मिलाता है, अंतर बताता है और सप्लायर को संदेश तैयार करता है।` : `${nonCompliantCount} invoice${nonCompliantCount === 1 ? "" : "s"} to review. The agent matches your books to GSTR-2B, explains gaps, and drafts supplier follow-ups.`}</p></div><span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] text-slate-600">{language === "hi" ? "एजेंट ने मिलान किया" : "Auto-matched"}</span></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3"><span className="text-[11px] text-slate-500">{language === "hi" ? "बाहरी संदेश भेजने से पहले आपकी मंज़ूरी ज़रूरी है" : "You approve before any supplier message is sent"}</span><button type="button" onClick={() => { const row = reconRows.find((item) => item.status === "MISSING_IN_2B" || item.status === "AMOUNT_MISMATCH"); if (row) openWhatsAppNudge(row); else setActiveTab("recon"); }} className="rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white">{language === "hi" ? "सप्लायर संदेश देखें" : "Review supplier follow-up"}</button></div></article>
            <article className="rounded-lg bg-slate-50 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="text-sm font-semibold text-slate-900">{language === "hi" ? "बिक्री इनवॉइस और टैक्स प्रवाह" : "Buyer invoices and tax flow"}</h3><p className="mt-1 text-xs leading-relaxed text-slate-600">{language === "hi" ? `${errorCount} बिक्री जाँच लंबित। एजेंट POS और GSTIN जाँचकर IGST बनाम CGST/SGST का सुझाव देता है।` : `${errorCount} sales check${errorCount === 1 ? "" : "s"} pending. The agent checks place of supply and GSTIN, then prepares the right IGST or CGST/SGST treatment.`}</p></div><span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] text-slate-600">{language === "hi" ? "कर प्रवाह जाँचा" : "Tax flow checked"}</span></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3"><span className="text-[11px] text-slate-500">{language === "hi" ? "सुधार की समीक्षा करें और दाख़िले से पहले मंज़ूरी दें" : "You review corrections and approve before filing"}</span><button type="button" onClick={() => setActiveTab("sales")} className="rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white">{language === "hi" ? "बिक्री जाँच खोलें" : "Review sales checks"}</button></div></article>
          </div><p className="mt-3 text-[11px] text-slate-500">{language === "hi" ? "Oolka में प्रस्तावित GST डेस्क · मिलान और गणना स्वचालित · संदेश और दाख़िला आपकी मंज़ूरी से" : "Proposed GST desk inside Oolka · matching and calculations run automatically · messages and filing stay under your approval"}</p>
        </section>

        {/* Workspace Tabs */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 pt-3 sm:px-6">
            <nav className="-mb-px flex flex-wrap gap-6" aria-label="Workspace Tabs">
              <button
                type="button"
                onClick={() => setActiveTab("recon")}
                className={`border-b-2 pb-3 text-sm font-semibold transition ${
                  activeTab === "recon"
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Purchases
                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                  {reconRows.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("sales")}
                className={`border-b-2 pb-3 text-sm font-semibold transition ${
                  activeTab === "sales"
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t("salesChecks")}
                {errorCount > 0 ? (
                  <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                    {errorCount} {language === "hi" ? "त्रुटि" : "Error"}
                  </span>
                ) : (
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {language === "hi" ? "सभी सही" : "All Valid"}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("gstr3b")}
                className={`border-b-2 pb-3 text-sm font-semibold transition ${
                  activeTab === "gstr3b"
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t("taxSummary")}
              </button>
            </nav>

            {recomputing && (
              <span className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t("updating")}
              </span>
            )}
          </div>

          {/* Tab 1: Purchase & ITC Reconciliation */}
          {activeTab === "recon" && (
            <div className="overflow-x-auto">
              <table className="recon-table w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">{t("invoice")}</th>
                    <th className="px-6 py-3.5">{t("supplier")}</th>
                    <th className="px-6 py-3.5 text-right">{t("booksTax")}</th>
                    <th className="px-6 py-3.5 text-right">{t("portal")}</th>
                    <th className="px-6 py-3.5 text-right">{t("eligible")}</th>
                    <th className="px-6 py-3.5">{t("status")}</th>
                    <th className="px-6 py-3.5 text-right">{t("action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reconRows.map((row) => {
                    const badge = STATUS_BADGE_MAP[row.status] || {
                      label: row.status,
                      classes: "bg-slate-100 text-slate-700 border-slate-200",
                    };
                    const canNudge =
                      row.status === "MISSING_IN_2B" || row.status === "AMOUNT_MISMATCH";

                    return (
                      <tr
                        key={`${row.gstin}-${row.invoice_no}-${row.status}`}
                        className="hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-4">
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {row.invoice_no}
                          </div>
                          {row.is_fuzzy_match && row.portal_invoice_no && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-200">
                              <Sparkles className="h-3 w-3" />
                              Fuzzy Match: {row.portal_invoice_no}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-900">{row.supplier}</div>
                          <div className="font-mono text-xs text-slate-500">{row.gstin}</div>
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-xs text-slate-700">
                          {formatINR(row.books_tax)}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-xs text-slate-700">
                          {formatINR(row.portal_tax)}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-xs font-semibold text-slate-900">
                          {row.eligible_itc !== undefined
                            ? formatINR(row.eligible_itc)
                            : formatINR(0)}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`status-pill inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                          >
                            {STATUS_LABELS[row.status]?.[language === "hi" ? 1 : 0] || badge.label}
                          </span>
                          {row.variance !== undefined && row.variance !== 0 && (
                            <div className="mt-1 text-[11px] font-medium text-amber-700">
                              {t("variance")} {formatINR(row.variance)}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {canNudge ? (
                            <button
                              type="button"
                              onClick={() => openWhatsAppNudge(row)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              {t("messageSupplier")}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {reconRows.length === 0 && !loading && (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-sm text-slate-500">
                        {t("noRows")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 2: Outward Sales Pre-Flight Check */}
          {activeTab === "sales" && (
            <div className="divide-y divide-slate-100">
              {(payload?.sales_invoices || []).map((inv) => {
                const err = salesErrorMap[inv.invoice_no];
                const totalTax = inv.igst + inv.cgst + inv.sgst;
                const homeState = payload.business_gstin.slice(0, 2);
                const isInterstate = inv.place_of_supply_state_code !== homeState;
                const hasTaxHeadIssue =
                  (isInterstate && (inv.cgst > 0 || inv.sgst > 0)) ||
                  (!isInterstate && inv.igst > 0);

                return (
                  <div
                    key={inv.invoice_no}
                    className={`flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      err ? "bg-rose-50/50" : "bg-white"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {inv.invoice_no}
                        </span>
                        <span className="text-sm font-semibold text-slate-800">
                          {inv.party_name}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                          {inv.party_gstin}
                        </span>
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                          POS: {inv.place_of_supply_state_code}{" "}
                          ({isInterstate ? "Interstate" : "Intrastate"})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span>Taxable: {formatINR(inv.taxable_value)}</span>
                        <span>•</span>
                        <span>IGST: {formatINR(inv.igst)}</span>
                        <span>•</span>
                        <span>CGST: {formatINR(inv.cgst)}</span>
                        <span>•</span>
                        <span>SGST: {formatINR(inv.sgst)}</span>
                        <span>•</span>
                        <span className="font-semibold text-slate-900">
                          Total Tax: {formatINR(totalTax)}
                        </span>
                      </div>

                      {err ? (
                        <ul className="mt-2 space-y-1">
                          {err.issues.map((issue, idx) => (
                            <li
                              key={idx}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700"
                            >
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              {issue}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Buyer and tax details checked
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      {err && hasTaxHeadIssue ? (
                        <button
                          type="button"
                          onClick={() => handleAutoFixTaxHead(inv.invoice_no)}
                          disabled={recomputing}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          Fix tax type
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Ready
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 3: GSTR-3B Ledger Breakdown */}
          {activeTab === "gstr3b" && gstr3b && (
            <div className="p-6 space-y-4">
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Tax category</th>
                      <th className="px-5 py-3 text-right">IGST</th>
                      <th className="px-5 py-3 text-right">CGST</th>
                      <th className="px-5 py-3 text-right">SGST</th>
                      <th className="px-5 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                    <tr>
                      <td className="px-5 py-3.5 font-sans text-sm font-semibold text-slate-900">
                        {t("taxSales")}
                      </td>
                      <td className="px-5 py-3.5 text-right">{formatINR(gstr3b.output_liability.igst)}</td>
                      <td className="px-5 py-3.5 text-right">{formatINR(gstr3b.output_liability.cgst)}</td>
                      <td className="px-5 py-3.5 text-right">{formatINR(gstr3b.output_liability.sgst)}</td>
                      <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                        {formatINR(gstr3b.output_liability.total)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3.5 font-sans text-sm font-semibold text-emerald-800">
                        {t("availableCredit")}
                      </td>
                      <td className="px-5 py-3.5 text-right text-emerald-700">
                        {formatINR(gstr3b.eligible_itc.igst)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-emerald-700">
                        {formatINR(gstr3b.eligible_itc.cgst)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-emerald-700">
                        {formatINR(gstr3b.eligible_itc.sgst)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-emerald-800">
                        {formatINR(gstr3b.eligible_itc.total)}
                      </td>
                    </tr>
                    <tr className="bg-indigo-50/60">
                      <td className="px-5 py-3.5 font-sans text-sm font-bold text-indigo-950">
                        {t("cashDue")}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-indigo-900">
                        {formatINR(gstr3b.net_cash_payable.igst)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-indigo-900">
                        {formatINR(gstr3b.net_cash_payable.cgst)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-indigo-900">
                        {formatINR(gstr3b.net_cash_payable.sgst)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-indigo-950">
                        {formatINR(gstr3b.net_cash_payable.total)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3.5 font-sans text-sm font-medium text-slate-600">
                        {t("carried")}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-600">
                        {formatINR(gstr3b.closing_itc_carryforward.igst)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-600">
                        {formatINR(gstr3b.closing_itc_carryforward.cgst)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-600">
                        {formatINR(gstr3b.closing_itc_carryforward.sgst)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-700">
                        {formatINR(
                          gstr3b.closing_itc_carryforward.igst +
                            gstr3b.closing_itc_carryforward.cgst +
                            gstr3b.closing_itc_carryforward.sgst
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="text-xs text-slate-500">
                Tax credits are applied in the order required by GST rules.
              </p>
            </div>
          )}
        </section>
      </main>


      <button type="button" onClick={() => setAssistantOpen(!assistantOpen)} className="assistant-launcher fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-lg" aria-label={t("assistant")}><Bot className="h-4 w-4" />{t("assistant")}</button>
      {assistantOpen && <aside className="assistant-panel fixed bottom-20 right-5 z-40 flex w-[min(24rem,calc(100vw-2rem))] flex-col rounded-xl border border-slate-200 bg-white shadow-xl" aria-label={t("assistant")}><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div className="flex items-center gap-2 font-semibold"><Bot className="h-4 w-4" />{t("assistant")}</div><button type="button" onClick={() => setAssistantOpen(false)} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="h-4 w-4" /></button></div><div className="px-4 pt-3 text-xs leading-relaxed text-slate-500">{t("assistantIntro")}</div><div className="flex flex-wrap gap-2 px-4 pt-3">{["quickPurchases", "quickSales", "quickCash"].map(key => <button key={key} type="button" onClick={() => submitAssistant(t(key))} className="rounded-full bg-slate-100 px-2.5 py-1.5 text-left text-[11px] text-slate-700 hover:bg-slate-200">{t(key)}</button>)}</div><div className="assistant-messages flex max-h-64 min-h-28 flex-col gap-2 overflow-y-auto px-4 py-3">{assistantMessages.map((message, index) => <div key={index} className={`max-w-[90%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed ${message.role === "user" ? "self-end bg-slate-900 text-white" : "self-start bg-slate-100 text-slate-800"}`}>{message.content}</div>)}{assistantMessages.length === 0 && <div className="self-start rounded-lg bg-slate-100 px-3 py-2 text-sm leading-relaxed text-slate-800">{t("assistantFallback")}</div>}</div><form className="flex gap-2 border-t border-slate-100 p-3" onSubmit={e => {e.preventDefault(); submitAssistant(assistantQuestion);}}><input value={assistantQuestion} onChange={e => setAssistantQuestion(e.target.value)} maxLength={800} placeholder={t("ask")} className="min-w-0 flex-1 rounded-md border border-slate-200 px-3 py-2 text-sm" /><button disabled={assistantBusy || !assistantQuestion.trim()} className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Send className="h-3.5 w-3.5" />{t("send")}</button></form></aside>}

      {/* WhatsApp Nudge Modal */}
      {nudgeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    WhatsApp Supplier Nudge
                  </h3>
                  <p className="text-xs text-slate-500">
                    {nudgeModal.row.supplier} • Invoice {nudgeModal.row.invoice_no}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNudgeModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
                {nudgeModal.message}
              </pre>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(nudgeModal.message);
                  setCopiedMsg(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedMsg ? "Copied!" : "Copy Message"}
              </button>
              <a
                href={nudgeModal.waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Open in WhatsApp
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
