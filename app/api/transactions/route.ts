// app/api/transactions/route.ts
import { NextResponse, NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import { getAssetUsdQuote } from "@/lib/assetPricing";

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || !token.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Find all transactions for this user
    const userId = token.sub ?? token.email;
    const transactions = await Transaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .lean();
    const enrichedTransactions = await Promise.all(transactions.map(async (transaction: any) => {
      if (
        transaction.type === "Deposit" &&
        transaction.paymentMethod === "crypto"
      ) {
        let unitPriceUsd = Number(transaction.unitPriceUsd);
        let priceQuotedAt = transaction.priceQuotedAt;
        if (!Number.isFinite(unitPriceUsd) || unitPriceUsd <= 0) {
          try {
            const quote = await getAssetUsdQuote(transaction.coin || transaction.originalCurrency);
            unitPriceUsd = quote.priceUsd;
            priceQuotedAt = quote.quotedAt;
          } catch {
            unitPriceUsd = 0;
          }
        }
        const cryptoQuantity = Number(transaction.assetQuantity ?? transaction.originalAmount ?? 0);
        const amount = unitPriceUsd > 0
          ? Math.round(cryptoQuantity * unitPriceUsd * 100) / 100
          : Number(transaction.amount || 0);
        return { ...transaction, amount, unitPriceUsd: unitPriceUsd || undefined, priceQuotedAt };
      }
      return transaction;
    }));

    return NextResponse.json({ transactions: enrichedTransactions });
  } catch (error) {
    console.error("Transaction API error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
