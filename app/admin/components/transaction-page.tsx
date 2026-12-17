"use client";

import React, { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import {
  Wallet, RefreshCw, CheckCircle, XCircle, ChevronDown, ChevronUp,
  ArrowUpRight, ArrowDownLeft, TrendingUp, DollarSign, Filter
} from "lucide-react";

interface Transaction {
  _id: string;
  user: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userAccountNumber?: string;
  type: "Deposit" | "Withdraw" | "Investment" | "Dividend";
  amount: number;
  fee?: number;
  feeLabel?: string;
  youReceive?: number;
  feePaid?: boolean;
  status: "Pending" | "Approved" | "Declined" | "Completed" | "Failed";
  reference?: string;
  createdAt: string;
  updatedAt?: string;
  details?: string;
  coin?: string;
  network?: string;
  walletAddress?: string;
  bankName?: string;
  accountNumber?: string;
  paymentMethod?: string;
  assetQuantity?: number;
  unitPriceUsd?: number;
  priceQuotedAt?: string;
  paymentReference?: string;
  paymentVerified?: boolean;
  paymentVerifiedBy?: string;
  paymentVerifiedAt?: string;
  paymentVerificationNote?: string;
  originalAmount?: number;
  originalCurrency?: string;
  giftCardBrand?: string;
  giftCardRegion?: string;
  giftCardType?: string;
  giftCardCode?: string;
  giftCardProofFileId?: string;
  giftCardVerifiedValue?: number;
  giftCardConversionRate?: number;
  giftCardFeePercent?: number;
  cryptoTransactionHash?: string;
}

const STATUS_TABS = ["Pending", "Completed", "Approved", "Declined", "Failed"] as const;
type StatusTab = typeof STATUS_TABS[number];

const TYPE_ICONS: Record<string, React.ReactNode> = {
  Deposit: <ArrowDownLeft className="w-4 h-4 text-green-400" />,
  Withdraw: <ArrowUpRight className="w-4 h-4 text-red-400" />,
  Investment: <TrendingUp className="w-4 h-4 text-blue-400" />,
  Dividend: <DollarSign className="w-4 h-4 text-yellow-400" />,
};

const statusColor = (s: string) => ({
  Pending: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  Approved: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Completed: "bg-green-500/15 text-green-400 border-green-500/30",
  Declined: "bg-red-500/15 text-red-400 border-red-500/30",
  Failed: "bg-red-500/15 text-red-400 border-red-500/30",
}[s] ?? "bg-white/10 text-white/60 border-white/10");

const formatUsd = (amount: number) =>
  amount.toLocaleString(undefined, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState<StatusTab>("Pending");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [verifiedGiftCardAmounts, setVerifiedGiftCardAmounts] = useState<Record<string, string>>({});
  const [verificationNotes, setVerificationNotes] = useState<Record<string, string>>({});

  const fetchTransactions = useCallback(async (status: StatusTab = activeStatus) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/transactions?status=${status}`);
      const data = await res.json();
      if (res.ok) {
        setTransactions(data.transactions || []);
      } else {
        toast.error(data.message || "Failed to fetch transactions");
      }
    } catch {
      toast.error("Error fetching transactions");
    } finally {
      setLoading(false);
    }
  }, [activeStatus]);

  useEffect(() => { fetchTransactions(activeStatus); }, [activeStatus]);

  const updateStatus = async (txId: string, newStatus: "Completed" | "Approved" | "Declined" | "Failed") => {
    setActionLoading(txId);
    try {
      const res = await fetch("/api/admin/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: txId, status: newStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Transaction updated");
        fetchTransactions(activeStatus);
        setExpandedId(null);
      } else {
        toast.error(data.message || "Failed to update");
      }
    } catch {
      toast.error("Error updating transaction");
    } finally {
      setActionLoading(null);
    }
  };

  const verifyPayment = async (transaction: Transaction) => {
    setActionLoading(transaction._id);
    try {
      const res = await fetch("/api/admin/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: transaction._id,
          verifyPayment: true,
          verificationNote: verificationNotes[transaction._id],
          ...(transaction.paymentMethod === "giftcard" ? { verifiedGiftCardAmount: Number(verifiedGiftCardAmounts[transaction._id]) } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Payment verification failed");
      toast.success(data.message || "Payment verified");
      fetchTransactions(activeStatus);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment verification failed");
    } finally {
      setActionLoading(null);
    }
  };

  // Summary counts per type for pending
  const summary = transactions.reduce((acc, t) => {
    acc[t.type] = (acc[t.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <Wallet className="w-7 h-7 text-primary" /> Transactions
            </h1>
            <p className="text-sm text-text-200 mt-1">{transactions.length} {activeStatus.toLowerCase()} transactions</p>
          </div>
          <button
            onClick={() => fetchTransactions(activeStatus)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-border-default hover:bg-white/10 transition text-sm w-fit"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Summary pills */}
        {activeStatus === "Pending" && Object.keys(summary).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(summary).map(([type, count]) => (
              <div key={type} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-border-default text-sm">
                {TYPE_ICONS[type]}
                <span className="text-text-200">{type}</span>
                <span className="font-bold text-foreground">{count}</span>
              </div>
            ))}
          </div>
        )}

        {/* Status Tabs */}
        <div className="flex gap-1 p-1 bg-white/5 rounded-xl border border-border-default overflow-x-auto">
          {STATUS_TABS.map((s) => (
            <button
              key={s}
              onClick={() => { setActiveStatus(s); setExpandedId(null); }}
              className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition flex-shrink-0 ${
                activeStatus === s
                  ? "bg-primary/20 text-primary border border-primary/30"
                  : "hover:bg-white/5 text-text-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Transactions List */}
        {loading ? (
          <div className="py-16 text-center text-text-300">Loading transactions...</div>
        ) : transactions.length === 0 ? (
          <div className="card p-12 text-center text-text-300">No {activeStatus.toLowerCase()} transactions.</div>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <div key={tx._id} className="card border border-border-default overflow-hidden">
                {/* Row */}
                <div
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 cursor-pointer hover:bg-white/5 transition"
                  onClick={() => setExpandedId(expandedId === tx._id ? null : tx._id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white/5 border border-border-default flex items-center justify-center shrink-0">
                      {TYPE_ICONS[tx.type] ?? <Wallet className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm">{tx.type}</p>
                        {tx.coin && <span className="text-xs px-1.5 py-0.5 rounded bg-white/10 text-text-200">{tx.coin}</span>}
                      </div>
                      <div className="mt-0.5 text-xs text-text-300 truncate">
                        <p className="font-semibold text-text-200">{tx.userName || tx.user}</p>
                        {tx.userEmail && <p className="truncate">{tx.userEmail}</p>}
                        {tx.userAccountNumber && <p className="font-mono truncate">Account: {tx.userAccountNumber}</p>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-12 sm:ml-0">
                    <span className="font-bold text-sm">
                      {tx.type === "Deposit" && tx.paymentMethod === "crypto"
                        ? tx.amount > 0
                          ? formatUsd(tx.amount)
                          : `${(tx.assetQuantity ?? tx.originalAmount ?? tx.amount).toLocaleString(undefined, { maximumFractionDigits: 8 })} ${tx.coin || tx.originalCurrency || ""}`
                        : !tx.assetQuantity && tx.details?.startsWith("Received ")
                        ? "USD value not recorded"
                        : formatUsd(tx.amount)}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-full border font-medium ${statusColor(tx.status)}`}>
                      {tx.status}
                    </span>
                    <span className="text-xs text-text-300 hidden sm:block">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </span>
                    {expandedId === tx._id ? <ChevronUp className="w-4 h-4 text-text-300" /> : <ChevronDown className="w-4 h-4 text-text-300" />}
                  </div>
                </div>

                {/* Expanded */}
                {expandedId === tx._id && (
                  <div className="border-t border-border-default p-4 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                      {[
                        tx.userName ? ["User", tx.userName] : null,
                        tx.userEmail ? ["User Email", tx.userEmail] : null,
                        tx.userAccountNumber ? ["User Account", tx.userAccountNumber] : null,
                        ["Reference", tx.reference],
                        tx.paymentMethod ? ["Payment Method", tx.paymentMethod] : null,
                        tx.paymentReference ? ["Payment Reference", tx.paymentReference] : null,
                        tx.paymentVerified !== undefined ? ["Payment Verified", tx.paymentVerified ? "Yes" : "No"] : null,
                        tx.paymentVerifiedBy ? ["Verified By", tx.paymentVerifiedBy] : null,
                        tx.paymentVerifiedAt ? ["Verified At", new Date(tx.paymentVerifiedAt).toLocaleString()] : null,
                        tx.paymentVerificationNote ? ["Verification Note", tx.paymentVerificationNote] : null,
                        tx.originalAmount !== undefined ? ["Submitted Value", `${tx.originalCurrency || ""} ${tx.originalAmount}`] : null,
                        tx.giftCardBrand ? ["Gift Card", `${tx.giftCardBrand} / ${tx.giftCardRegion} / ${tx.giftCardType}`] : null,
                        tx.giftCardCode ? ["Gift Card Code", tx.giftCardCode] : null,
                        tx.giftCardVerifiedValue !== undefined ? ["Verified Card Value", `${tx.originalCurrency} ${tx.giftCardVerifiedValue}`] : null,
                        tx.giftCardConversionRate !== undefined ? ["USD Rate", String(tx.giftCardConversionRate)] : null,
                        tx.giftCardFeePercent !== undefined ? ["Conversion Fee", `${tx.giftCardFeePercent}%`] : null,
                        tx.cryptoTransactionHash ? ["Blockchain Hash", tx.cryptoTransactionHash] : null,
                        ["Created", new Date(tx.createdAt).toLocaleString()],
                        ["Amount (USD)", tx.type === "Deposit" && tx.paymentMethod === "crypto"
                          ? tx.amount > 0 ? formatUsd(tx.amount) : "Not recorded; crypto quantity shown below"
                          : !tx.assetQuantity && tx.details?.startsWith("Received ") ? "Not recorded for this legacy top-up" : formatUsd(tx.amount)],
                        tx.assetQuantity !== undefined ? ["Asset quantity", `${tx.assetQuantity.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${tx.coin || ""}`] : null,
                        tx.unitPriceUsd !== undefined ? ["USD price at credit", `${formatUsd(tx.unitPriceUsd)} per ${tx.coin || "asset"}`] : null,
                        tx.priceQuotedAt ? ["Price quote time", new Date(tx.priceQuotedAt).toLocaleString()] : null,
                        tx.fee ? ["Fee", `$${tx.fee} ${tx.feeLabel || ""}`] : null,
                        tx.youReceive ? ["You Receive", `$${tx.youReceive.toLocaleString()}`] : null,
                        tx.coin ? ["Coin", tx.coin] : null,
                        tx.network ? ["Network", tx.network] : null,
                        tx.walletAddress ? ["Wallet", tx.walletAddress] : null,
                        tx.bankName ? ["Bank", tx.bankName] : null,
                        tx.accountNumber ? ["Account No.", tx.accountNumber] : null,
                        tx.feePaid !== undefined ? ["Fee Paid", tx.feePaid ? "Yes" : "No"] : null,
                        ].filter((x): x is [string, string] => Boolean(x)).map(([label, value]) => (
                        <div key={label as string} className="p-3 bg-white/5 rounded-lg border border-border-default">
                          <p className="text-xs text-text-300 mb-1">{label}</p>
                          <p className="font-medium truncate text-xs sm:text-sm">{value || "—"}</p>
                        </div>
                      ))}
                    </div>

                    {tx.details && (
                      <div className="p-3 bg-white/5 rounded-lg border border-border-default text-sm">
                        <p className="text-xs text-text-300 mb-1">Details</p>
                        <p className="text-text-200">{tx.details.replace(/^Admin top-up:\s*/i, "")}</p>
                      </div>
                    )}

                    {tx.giftCardProofFileId && (
                      <a href={`/api/deposits/proof?fileId=${encodeURIComponent(tx.giftCardProofFileId)}`} target="_blank" rel="noreferrer" className="text-sm text-primary underline">
                        View gift-card proof
                      </a>
                    )}

                    {/* Actions — only for Pending */}
                    {tx.status === "Pending" && (
                      <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-border-default">
                        {!tx.paymentVerified && tx.type === "Deposit" && (
                          <div className="w-full flex flex-wrap items-end justify-end gap-2">
                            <label className="text-xs text-text-200">
                              How was payment checked?
                              <input type="text" minLength={8} maxLength={500} value={verificationNotes[tx._id] || ""} onChange={(event) => setVerificationNotes((previous) => ({ ...previous, [tx._id]: event.target.value }))} className="mt-1 block w-64 px-3 py-2 rounded-lg bg-white/5 border border-border-default text-sm" placeholder="Provider dashboard, receipt, on-chain status..." />
                            </label>
                            {tx.paymentMethod === "giftcard" && (
                              <label className="text-xs text-text-200">
                                Verified value ({tx.originalCurrency})
                                <input type="number" min="0.01" max={tx.originalAmount} step="0.01" value={verifiedGiftCardAmounts[tx._id] || ""} onChange={(event) => setVerifiedGiftCardAmounts((previous) => ({ ...previous, [tx._id]: event.target.value }))} className="mt-1 block w-40 px-3 py-2 rounded-lg bg-white/5 border border-border-default text-sm" />
                              </label>
                            )}
                            <button onClick={() => verifyPayment(tx)} disabled={actionLoading === tx._id || (verificationNotes[tx._id] || "").trim().length < 8 || (tx.paymentMethod === "giftcard" && !verifiedGiftCardAmounts[tx._id])} className="px-4 py-2 text-sm rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25 transition disabled:opacity-50">
                              {actionLoading === tx._id ? "Verifying..." : "Mark Payment Verified"}
                            </button>
                          </div>
                        )}
                        <button
                          onClick={() => updateStatus(tx._id, "Declined")}
                          disabled={actionLoading === tx._id}
                          className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 hover:bg-red-500/25 transition disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" /> Decline
                        </button>
                        <button
                          onClick={() => updateStatus(tx._id, "Approved")}
                          title={!tx.paymentVerified && tx.type === "Deposit" ? "Verify payment first" : undefined}
                          aria-disabled={!tx.paymentVerified && tx.type === "Deposit"}
                          className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 hover:bg-blue-500/25 transition disabled:opacity-50"
                          disabled={!tx.paymentVerified && tx.type === "Deposit" || actionLoading === tx._id}
                        >
                          <CheckCircle className="w-4 h-4" />
                          {actionLoading === tx._id ? "Updating..." : "Approve"}
                        </button>
                        <button
                          onClick={() => updateStatus(tx._id, "Completed")}
                          title={!tx.paymentVerified && tx.type === "Deposit" ? "Verify payment first" : undefined}
                          aria-disabled={!tx.paymentVerified && tx.type === "Deposit"}
                          disabled={!tx.paymentVerified && tx.type === "Deposit" || actionLoading === tx._id}
                          className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-green-500/15 border border-green-500/30 text-green-400 hover:bg-green-500/25 transition disabled:opacity-50"
                        >
                          <CheckCircle className="w-4 h-4" /> Complete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}