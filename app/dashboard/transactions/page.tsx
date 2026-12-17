'use client';

import React, { useEffect, useState } from "react";
import { Loader2, ArrowDownCircle, ArrowUpCircle, TrendingUp, XCircle } from "lucide-react";

type Transaction = {
  _id: string;
  type: "Deposit" | "Withdraw" | "Investment" | "Dividend";
  amount: number;
  status: "Pending" | "Completed" | "Failed";
  reference?: string;
  details?: string;
  paymentMethod?: string;
  coin?: string;
  assetQuantity?: number;
  originalAmount?: number;
  originalCurrency?: string;
  unitPriceUsd?: number;
  priceQuotedAt?: string;
  createdAt: string;
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [portfolioValueUsd, setPortfolioValueUsd] = useState<number | null>(null);
  const [portfolioPriceIncomplete, setPortfolioPriceIncomplete] = useState(false);
  const [unpricedPortfolioSymbols, setUnpricedPortfolioSymbols] = useState<string[]>([]);

  useEffect(() => {
    async function fetchTransactions() {
      try {
        const res = await fetch("/api/transactions");
        const data = await res.json();
        setTransactions(data.transactions || []);
      } catch (err) {
        console.error("Failed to fetch transactions", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTransactions();

    fetch("/api/assets/prices?summary=1")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch portfolio value");
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data.priceUnavailableSymbols) && data.priceUnavailableSymbols.length) {
          setPortfolioPriceIncomplete(true);
          setUnpricedPortfolioSymbols(data.priceUnavailableSymbols);
          return;
        }
        if (Number.isFinite(data.totalBalance)) setPortfolioValueUsd(data.totalBalance);
      })
      .catch((err) => {
        console.error("Failed to fetch portfolio value", err);
        setPortfolioPriceIncomplete(true);
        setUnpricedPortfolioSymbols(["Price service"]);
      });
  }, []);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "Deposit":
        return <ArrowDownCircle className="w-5 h-5 text-green-400" />;
      case "Withdraw":
        return <ArrowUpCircle className="w-5 h-5 text-red-400" />;
      case "Investment":
        return <TrendingUp className="w-5 h-5 text-blue-400" />;
      case "Dividend":
        return <TrendingUp className="w-5 h-5 text-yellow-400" />;
      default:
        return <XCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const currency = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="card p-6 rounded-3xl shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h2 className="text-2xl font-bold text-accent">Transaction History</h2>
        <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
          <p className="text-xs text-muted">Current portfolio value (live estimate)</p>
          <p className="text-lg font-bold text-white">
            {portfolioPriceIncomplete ? "Incomplete price data" : portfolioValueUsd == null ? "Loading prices..." : currency.format(portfolioValueUsd)}
          </p>
          {unpricedPortfolioSymbols.length > 0 && (
            <p className="text-xs text-amber-400">
              No current USD quote for: {unpricedPortfolioSymbols.join(", ")}
            </p>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-muted">
          <Loader2 className="w-6 h-6 animate-spin mr-2 text-accent" /> Loading...
        </div>
      ) : transactions.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-muted">
            <thead>
              <tr className="bg-black/20 text-muted text-xs uppercase tracking-wider">
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Asset credited</th>
                <th className="px-4 py-3">Amount (USD)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => {
                const legacyTopUp = !tx.assetQuantity && tx.details?.startsWith("Received ");
                const legacySymbol = legacyTopUp ? tx.details?.slice("Received ".length) : undefined;
                const cryptoDeposit = tx.type === "Deposit" && tx.paymentMethod === "crypto";
                const submittedCryptoAmount = tx.assetQuantity ?? tx.originalAmount ?? (cryptoDeposit ? tx.amount : undefined);
                const submittedCryptoSymbol = tx.coin || tx.originalCurrency;
                const details = tx.details?.replace(/^Admin top-up:\s*/i, "");
                return (
                <tr key={tx._id} className="border-t border-white/6 hover:bg-white/6 transition">
                  <td className="px-4 py-3 flex items-center gap-2">
                    {getTypeIcon(tx.type)}
                    <span>{tx.type}</span>
                  </td>
                  <td className="px-4 py-3">
                    {cryptoDeposit && submittedCryptoAmount != null && submittedCryptoSymbol
                      ? `${submittedCryptoAmount.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${submittedCryptoSymbol}`
                      : tx.assetQuantity != null && tx.coin
                      ? `${tx.assetQuantity.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${tx.coin}`
                      : legacyTopUp
                        ? `${tx.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${legacySymbol}`
                        : "--"}
                    {tx.unitPriceUsd != null && (
                      <p className="text-xs text-muted">
                        @ {currency.format(tx.unitPriceUsd)} each
                      </p>
                    )}
                    {tx.priceQuotedAt && (
                      <p className="text-xs text-muted">
                        Quoted {new Date(tx.priceQuotedAt).toLocaleString()}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-white">
                    {cryptoDeposit && tx.amount > 0 ? currency.format(tx.amount) : cryptoDeposit ? "Not recorded" : legacyTopUp ? "Not recorded" : currency.format(tx.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${tx.status === "Completed" ? "bg-emerald-100 text-emerald-700" : tx.status === "Pending" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted">{tx.reference || "--"}</td>
                  <td className="px-4 py-3 text-muted">
                    {legacyTopUp ? "Legacy top-up; USD value at credit time was not recorded." : details || "--"}
                  </td>
                  <td className="px-4 py-3 text-muted">{new Date(tx.createdAt).toLocaleString()}</td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center text-muted py-10">No transactions found.</div>
      )}
    </div>
  );
}
