import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import Asset from "@/models/Asset";
import User from "@/models/User";
import PaymentSettings from "@/models/PaymentSettings";
import { decryptPaymentSecret } from "@/lib/paymentSecrets";
import { getAssetUsdQuote } from "@/lib/assetPricing";

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const searchParams = new URL(req.url).searchParams;
    const status = searchParams.get("status"); // Pending / Completed / Failed

    const filter: any = {};
    if (status) filter.status = status;

    const transactions = await Transaction.find(filter)
      .select("+giftCardCodeEncrypted")
      .populate("user", "fullName email accountNumber")
      .sort({ createdAt: -1 })
      .lean();
    const safeTransactions = await Promise.all(transactions.map(async (transaction: any) => {
      let giftCardCode: string | undefined;
      if (transaction.giftCardCodeEncrypted) {
        try {
          giftCardCode = decryptPaymentSecret(transaction.giftCardCodeEncrypted);
        } catch {
          giftCardCode = undefined;
        }
      }
      const { giftCardCodeEncrypted: _encrypted, ...safeTransaction } = transaction;
      const populatedUser = transaction.user && typeof transaction.user === "object" ? transaction.user : null;
      const userName = transaction.userName || populatedUser?.fullName || "Unknown user";
      const userEmail = transaction.userEmail || populatedUser?.email || "";
      const userAccountNumber = transaction.userAccountNumber || populatedUser?.accountNumber || "";
      let amount = Number(transaction.amount || 0);
      let unitPriceUsd = transaction.unitPriceUsd;
      let priceQuotedAt = transaction.priceQuotedAt;
      if (
        transaction.type === "Deposit" &&
        transaction.paymentMethod === "crypto" &&
        (!Number.isFinite(unitPriceUsd) || unitPriceUsd <= 0)
      ) {
        try {
          const quote = await getAssetUsdQuote(transaction.coin || transaction.originalCurrency);
          unitPriceUsd = quote.priceUsd;
          priceQuotedAt = quote.quotedAt;
          const cryptoQuantity = Number(transaction.assetQuantity ?? transaction.originalAmount ?? 0);
          amount = Math.round(cryptoQuantity * unitPriceUsd * 100) / 100;
        } catch {
          // Keep the record usable if the live price provider is temporarily unavailable.
        }
      }
      return {
        ...safeTransaction,
        amount,
        unitPriceUsd,
        priceQuotedAt,
        userId: String(populatedUser?._id || transaction.user || ""),
        userName,
        userEmail,
        userAccountNumber,
        user: userName,
        giftCardCode,
      };
    }));
    return NextResponse.json({ transactions: safeTransactions });
  } catch (err) {
    console.error("Admin transactions error:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await connectDB();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { transactionId, status } = body;

    if (!transactionId || (status !== undefined && !["Pending", "Completed", "Approved", "Declined", "Failed"].includes(status))) {
      return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
    }

    let transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return NextResponse.json({ message: "Transaction not found" }, { status: 404 });
    }

    if (body.verifyPayment === true) {
      const verificationNote = String(body.verificationNote || "").trim();
      if (verificationNote.length < 8 || verificationNote.length > 500) {
        return NextResponse.json({ message: "Add a verification note describing how the payment was checked" }, { status: 400 });
      }
      if (transaction.type !== "Deposit" || transaction.status !== "Pending") {
        return NextResponse.json({ message: "Only pending deposits can be verified" }, { status: 409 });
      }
      if (transaction.paymentVerified) {
        return NextResponse.json({ message: "Payment is already verified" }, { status: 409 });
      }

      if (transaction.paymentMethod === "giftcard") {
        const verifiedValue = Number(body.verifiedGiftCardAmount);
        if (!Number.isFinite(verifiedValue) || verifiedValue <= 0 || verifiedValue > transaction.originalAmount) {
          return NextResponse.json({ message: "Enter a valid verified gift-card value no greater than the submitted denomination" }, { status: 400 });
        }
        const settings = await PaymentSettings.findOne().lean() as any;
        const currency = String(transaction.originalCurrency || "").toUpperCase();
        const rate = Number(settings?.giftCardRates?.[currency]);
        const feePercent = Number(settings?.giftCardFeePercent ?? 0);
        if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(feePercent) || feePercent < 0 || feePercent >= 100) {
          return NextResponse.json({ message: `A valid ${currency} conversion rate and fee must be configured` }, { status: 400 });
        }
        transaction.giftCardVerifiedValue = verifiedValue;
        transaction.giftCardConversionRate = rate;
        transaction.giftCardFeePercent = feePercent;
        transaction.amount = Math.round(verifiedValue * rate * (1 - feePercent / 100) * 100) / 100;
        transaction.coin = "USD";
      }

      transaction.paymentVerified = true;
      transaction.paymentVerifiedBy = String(token.email || token.sub || "admin");
      transaction.paymentVerifiedAt = new Date();
      transaction.paymentVerificationNote = verificationNote;
      transaction.updatedAt = new Date();
      await transaction.save();
      return NextResponse.json({ message: "Payment marked verified; it can now be approved", transaction });
    }

    if (status === undefined) {
      return NextResponse.json({ message: "A transaction status or payment verification action is required" }, { status: 400 });
    }

    // ── Handle withdrawal-specific logic ───────────────────────────────────
    if (transaction.type === "Withdraw") {
      if (transaction.status !== "Pending") {
        return NextResponse.json(
          { message: "This withdrawal has already been processed" },
          { status: 409 }
        );
      }

      const symbol = (transaction.coin || "USD").toUpperCase();

      if (status === "Declined") {
        // ── Revert balance when declining ──────────────────────────────────
        const asset = await Asset.findOneAndUpdate(
          {
            user: transaction.user,
            symbol,
            pendingWithdrawal: { $gte: transaction.amount },
          },
          {
            $inc: {
              quantity: transaction.amount,
              pendingWithdrawal: -transaction.amount,
            },
          },
          { new: true }
        );
        if (!asset) {
          return NextResponse.json({ message: "Withdrawal balance is out of sync" }, { status: 409 });
        }
      } else if (status === "Approved" || status === "Completed") {
        // ── Clear pending withdrawal when approving/completing ──────────────
        const asset = await Asset.findOneAndUpdate(
          {
            user: transaction.user,
            symbol,
            pendingWithdrawal: { $gte: transaction.amount },
          },
          { $inc: { pendingWithdrawal: -transaction.amount } },
          { new: true }
        );
        if (!asset) {
          return NextResponse.json({ message: "Withdrawal balance is out of sync" }, { status: 409 });
        }
      }
    }

    if (
      transaction.type === "Deposit" &&
      (status === "Approved" || status === "Completed") &&
      transaction.status === "Pending"
    ) {
      if (!transaction.paymentVerified) {
        return NextResponse.json({ message: "Verify the payment before approving or completing this deposit" }, { status: 409 });
      }
      if (transaction.paymentMethod === "giftcard" && (!transaction.giftCardVerifiedValue || transaction.amount <= 0)) {
        return NextResponse.json({ message: "Gift-card value must be verified and converted before approval" }, { status: 409 });
      }
      const claimedDeposit = await Transaction.findOneAndUpdate(
        { _id: transaction._id, type: "Deposit", status: "Pending", paymentVerified: true, depositCredited: { $ne: true }, depositProcessing: { $ne: true } },
        { $set: { depositProcessing: true, updatedAt: new Date() } },
        { new: true }
      );
      if (!claimedDeposit) {
        return NextResponse.json({ message: "Deposit has already been processed" }, { status: 409 });
      }
      transaction = claimedDeposit;
      try {
        const user = await User.findById(transaction.user);
        if (!user) {
          await Transaction.updateOne({ _id: transaction._id, depositProcessing: true }, { $set: { depositProcessing: false } });
          return NextResponse.json({ message: "Deposit user not found" }, { status: 404 });
        }

        const symbol = (transaction.coin || "USD").toUpperCase();
        const creditQuantity = transaction.paymentMethod === "crypto"
          ? Number(transaction.assetQuantity ?? transaction.originalAmount ?? transaction.amount)
          : transaction.amount;
        if (transaction.paymentMethod === "crypto") {
          try {
            const quote = await getAssetUsdQuote(symbol);
            transaction.unitPriceUsd = quote.priceUsd;
            transaction.priceQuotedAt = quote.quotedAt;
            transaction.originalCurrency = symbol;
            transaction.originalAmount = creditQuantity;
            transaction.assetQuantity = creditQuantity;
            transaction.amount = Math.round(creditQuantity * quote.priceUsd * 100) / 100;
          } catch {
            transaction.amount = 0;
          }
        }
        let asset = await Asset.findOne({ user: user._id, symbol });
        if (asset) {
          asset.quantity = (asset.quantity || 0) + creditQuantity;
          await asset.save();
        } else {
          asset = await Asset.create({
            user: user._id,
            type: symbol === "USD" ? "Cash" : "Crypto",
            symbol,
            name: symbol === "USD" ? "US Dollar" : symbol,
            quantity: transaction.paymentMethod === "crypto"
              ? Number(transaction.assetQuantity ?? transaction.originalAmount ?? transaction.amount)
              : transaction.amount,
            price: symbol === "USD" ? 1 : 0,
          });
          user.assets = user.assets || [];
          user.assets.push(asset._id);
          await user.save();
        }

        const finalized = await Transaction.findOneAndUpdate(
          { _id: transaction._id, status: "Pending", depositProcessing: true, depositCredited: { $ne: true } },
          { $set: { status, depositCredited: true, depositProcessing: false, updatedAt: new Date() } },
          { new: true }
        );
        if (!finalized) throw new Error("Deposit could not be finalized after credit");
        transaction = finalized;
      } catch (error) {
        await Transaction.updateOne({ _id: transaction._id, depositProcessing: true, depositCredited: { $ne: true } }, { $set: { depositProcessing: false } });
        throw error;
      }

      transaction.depositCredited = true;
    }

    transaction.status = status;
    transaction.updatedAt = new Date();
    await transaction.save();

    return NextResponse.json({ message: "Transaction status updated", transaction });
  } catch (err) {
    console.error("Admin transactions PATCH error:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
