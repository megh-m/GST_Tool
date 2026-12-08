import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeCheck,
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

const STATUS_BADGE_MAP = {
  MATCHED: {
    label: "MATCHED",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  AMOUNT_MISMATCH: {
    label: "AMOUNT MISMATCH",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
  },
  MISSING_IN_2B: {
    label: "MISSING IN 2B",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
  BLOCKED_SEC_17_5: {
    label: "BLOCKED SEC 17(5)",
    classes: "bg-slate-100 text-slate-700 border-slate-300",
  },
  MISSING_IN_BOOKS: {
    label: "MISSING IN BOOKS",
    classes: "bg-violet-50 text-violet-700 border-violet-200",
  },
};

export default function App() {
  const [payload, setPayload] = useState(null);
  const [autopilotResult, setAutopilotResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recomputing, setRecomputing] = useState(false);
  const [apiError, setApiError] = useState("");
  const [activeTab, setActiveTab] = useState("recon");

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
      `Blocked / At-Risk ITC: *${formatINR(blockedAmount)}*.`,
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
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
                  MSME GST Autopilot
                </h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">
                  {autopilotResult?.return_period || "Loading..."}
                </span>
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
            <button
              type="button"
              onClick={loadDemo}
              disabled={loading || recomputing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Reset Demo
            </button>

            {errorCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                <ShieldAlert className="h-4 w-4" />
                {errorCount} Outward {errorCount === 1 ? "Error" : "Errors"} Blocking
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Pre-Flight Cleared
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
                  Verifying EVC...
                </>
              ) : arnReceipt ? (
                <>
                  <BadgeCheck className="h-4 w-4" />
                  Filed • ARN {arnReceipt.arn}
                </>
              ) : (
                <>
                  <FileCheck2 className="h-4 w-4" />
                  Approve & File Returns via EVC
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
                <p className="font-semibold">Backend Connection Error</p>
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
                  GSTR-1 & GSTR-3B Filed Successfully via EVC!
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

        {/* Live GSTIN Quick-Verifier Bar */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <Search className="h-4 w-4 text-indigo-600" />
                Live GSTIN Quick-Verifier
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={15}
                  value={gstinInput}
                  onChange={(e) => setGstinInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === "Enter" && handleVerifyGstin()}
                  placeholder="Enter 15-char GSTIN"
                  className="w-52 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => handleVerifyGstin()}
                  disabled={verifyingGstin}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {verifyingGstin && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Verify
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleVerifyGstin("00AAAAA0000A1ZT")}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                Test Sandbox: 00AAAAA0000A1ZT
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
                  {gstinResult.source}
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
                1. Output Tax (Sales)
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
                2. Verified ITC (GSTR-2B)
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700">
              {gstr3b ? formatINR(gstr3b.eligible_itc.total) : "—"}
            </p>
            {gstr3b && (
              <p className="mt-2 text-xs text-slate-500">
                Includes opening ITC + auto-matched GSTR-2B credit
              </p>
            )}
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Blocked / At-Risk ITC
              </span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-amber-900">
              {autopilotResult ? formatINR(autopilotResult.at_risk_itc) : "—"}
            </p>
            <p className="mt-2 text-xs font-medium text-amber-800">
              {nonCompliantCount} non-compliant / blocked supplier{" "}
              {nonCompliantCount === 1 ? "invoice" : "invoices"}
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-800">
                3. Net Cash Payable
              </span>
              <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-indigo-950">
              {gstr3b ? formatINR(gstr3b.net_cash_payable.total) : "—"}
            </p>
            <p className="mt-2 text-xs text-indigo-700">
              After Sec 49A/49B IGST → CGST/SGST cross-offset
            </p>
          </div>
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
                Purchase & ITC Reconciliation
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
                Outward Sales Pre-Flight Check
                {errorCount > 0 ? (
                  <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                    {errorCount} Error
                  </span>
                ) : (
                  <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    All Valid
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
                GSTR-3B Ledger Breakdown
              </button>
            </nav>

            {recomputing && (
              <span className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Recalculating...
              </span>
            )}
          </div>

          {/* Tab 1: Purchase & ITC Reconciliation */}
          {activeTab === "recon" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Invoice #</th>
                    <th className="px-6 py-3.5">Supplier & GSTIN</th>
                    <th className="px-6 py-3.5 text-right">Books Tax</th>
                    <th className="px-6 py-3.5 text-right">GSTR-2B Tax</th>
                    <th className="px-6 py-3.5 text-right">Eligible ITC</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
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
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                          {row.variance !== undefined && row.variance !== 0 && (
                            <div className="mt-1 text-[11px] font-medium text-amber-700">
                              Variance: {formatINR(row.variance)}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {canNudge ? (
                            <button
                              type="button"
                              onClick={() => openWhatsAppNudge(row)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Nudge on WhatsApp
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
                        No reconciliation records loaded.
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
                          GSTIN & Place-of-Supply Tax Head Validated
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
                          1-Click Auto-Fix Tax Head
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          READY FOR GSTR-1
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
                      <th className="px-5 py-3">GSTR-3B Settlement Head</th>
                      <th className="px-5 py-3 text-right">IGST</th>
                      <th className="px-5 py-3 text-right">CGST</th>
                      <th className="px-5 py-3 text-right">SGST</th>
                      <th className="px-5 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                    <tr>
                      <td className="px-5 py-3.5 font-sans text-sm font-semibold text-slate-900">
                        Output Tax Liability (GSTR-1)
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
                        Eligible ITC Available (Opening + GSTR-2B)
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
                        Net Cash Payable (Sec 49A/49B)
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
                        Closing ITC Carryforward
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
                Section 49A/49B Rule Applied: IGST credit is exhausted first against IGST, then
                CGST, then SGST output liability before applying CGST or SGST ITC.
              </p>
            </div>
          )}
        </section>
      </main>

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
