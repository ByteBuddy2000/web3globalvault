import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { createHash } from "crypto";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import PaymentSettings from "@/models/PaymentSettings";
import Transaction from "@/models/Transaction";
import { getGridFS } from "@/lib/gridfs";
import { encryptPaymentSecret } from "@/lib/paymentSecrets";
import { isValidCryptoAddress } from "@/lib/cryptoAddressValidation";
import { getAssetUsdQuote } from "@/lib/assetPricing";

const METHODS = ["bank", "card", "paypal", "giftcard", "cashapp", "crypto"] as const;
type DepositMethod = (typeof METHODS)[number];

function makeReference() {
  return `DEP-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

const SUPPORTED_GIFT_CARD_CURRENCIES = ["USD", "GBP", "EUR", "CAD"];

function normalizeReference(value: unknown) {
  return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const user = await User.findOne({ email: token.email });
    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    const body = await req.json();
    const method = String(body.method || "") as DepositMethod;
    const amount = Number(body.amount);

    if (!METHODS.includes(method) || !Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
      return NextResponse.json({ message: "Invalid deposit method or amount" }, { status: 400 });
    }

    const paymentReference = String(body.paymentReference || "").trim();
    let paymentReferenceKey: string | undefined;
    let giftCardCodeKey: string | undefined;
    let cryptoTransactionHash: string | undefined;
    let giftCardCodeEncrypted: string | undefined;
    let giftCardProofFileId: mongoose.Types.ObjectId | undefined;
    let originalCurrency = "USD";
    let giftCardBrand: string | undefined;
    let giftCardRegion: string | undefined;
    let giftCardType: string | undefined;
    let coin = "USD";
    let details = "";
    let assetQuantity: number | undefined;
    let originalAmount: number | undefined;
    let unitPriceUsd: number | undefined;
    let priceQuotedAt: Date | undefined;

    if (["bank", "card", "paypal", "cashapp"].includes(method)) {
      if (paymentReference.length < 4 || paymentReference.length > 160) {
        return NextResponse.json({ message: "A valid payment reference is required" }, { status: 400 });
      }
      paymentReferenceKey = createHash("sha256").update(normalizeReference(paymentReference)).digest("hex");
    }

    const paymentSettingsDoc = await PaymentSettings.findOne().lean();
    const paymentSettings = paymentSettingsDoc as any;
    if (method === "bank" && (!paymentSettings?.bank?.bankName || !paymentSettings?.bank?.accountNumber)) {
      return NextResponse.json({ message: "Bank deposits are not configured" }, { status: 400 });
    }
    if (method === "card" && !paymentSettings?.card?.paymentLink) {
      return NextResponse.json({ message: "Card checkout is not configured" }, { status: 400 });
    }
    if (method === "paypal" && !paymentSettings?.paypal?.email && !paymentSettings?.paypal?.link) {
      return NextResponse.json({ message: "PayPal is not configured" }, { status: 400 });
    }
    if (method === "cashapp" && !paymentSettings?.cashapp?.tag) {
      return NextResponse.json({ message: "Cash App is not configured" }, { status: 400 });
    }
    if (method === "giftcard" && !paymentSettings?.giftcard?.recipient) {
      return NextResponse.json({ message: "Gift-card deposits are not configured" }, { status: 400 });
    }

    if (method === "bank") {
      const bankName = String(body.bankName || "").trim();
      const accountNumber = String(body.accountNumber || "").trim();
      if (!bankName || !/^\d{10,}$/.test(accountNumber)) {
        return NextResponse.json({ message: "Valid bank details are required" }, { status: 400 });
      }
      details = `Bank deposit from ${bankName} (account ****${accountNumber.slice(-4)}); reference ${paymentReference}`;
    }

    if (method === "card") {
      if (body.cardNumber || body.cardExpiry || body.cardCVV) {
        return NextResponse.json({ message: "Never submit card numbers or CVV to this service" }, { status: 400 });
      }
      details = `Card deposit payment reference ${paymentReference}`;
    }

    if (method === "paypal") {
      details = `PayPal deposit payment reference ${paymentReference}`;
    }

    if (method === "giftcard") {
      const giftCardCode = String(body.giftCardCode || body.giftcardCode || "").trim();
      originalCurrency = String(body.giftCardCurrency || "").trim().toUpperCase();
      giftCardBrand = String(body.giftCardBrand || "").trim();
      giftCardRegion = String(body.giftCardRegion || "").trim();
      giftCardType = String(body.giftCardType || "").trim().toLowerCase();
      const receiptReference = paymentReference;
      const proofId = String(body.giftCardProofFileId || "");
      if (!giftCardCode || giftCardCode.length > 200 || !giftCardBrand || giftCardBrand.length > 80 ||
        !giftCardRegion || giftCardRegion.length > 80 || !SUPPORTED_GIFT_CARD_CURRENCIES.includes(originalCurrency) ||
        !["digital", "physical"].includes(giftCardType) || !mongoose.isValidObjectId(proofId) || !Number.isFinite(amount) || amount > 100_000) {
        return NextResponse.json({ message: "Complete the gift card details and attach proof" }, { status: 400 });
      }
      if (receiptReference.length > 160) {
        return NextResponse.json({ message: "Receipt reference is too long" }, { status: 400 });
      }
      const rate = Number(paymentSettings?.giftCardRates?.[originalCurrency] ?? (originalCurrency === "USD" ? 1 : NaN));
      const feePercent = Number(paymentSettings?.giftCardFeePercent ?? 0);
      if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(feePercent) || feePercent < 0 || feePercent >= 100) {
        return NextResponse.json({ message: `Gift-card conversion is not configured for ${originalCurrency}` }, { status: 400 });
      }
      const [proofFile] = await getGridFS().find({ _id: new mongoose.Types.ObjectId(proofId) }).toArray();
      if (!proofFile || proofFile.metadata?.ownerId !== String(user._id) || proofFile.metadata?.type !== "payment_proof") {
        return NextResponse.json({ message: "Gift card proof upload is invalid" }, { status: 400 });
      }
      giftCardProofFileId = new mongoose.Types.ObjectId(proofId);
      giftCardCodeEncrypted = encryptPaymentSecret(giftCardCode);
      giftCardCodeKey = createHash("sha256").update(`${giftCardBrand.toLowerCase()}:${normalizeReference(giftCardCode)}`).digest("hex");
      if (!receiptReference) return NextResponse.json({ message: "A receipt or order reference is required for gift-card deposits" }, { status: 400 });
      paymentReferenceKey = createHash("sha256").update(normalizeReference(receiptReference)).digest("hex");
      details = `Gift card deposit pending verification: ${giftCardBrand}, ${giftCardRegion}, ${originalCurrency} ${amount}; ${giftCardType}${receiptReference ? `; receipt ${receiptReference}` : ""}`;
    }

    if (method === "cashapp") {
      details = `Cash App deposit payment reference ${paymentReference}`;
    }

    if (method === "crypto") {
      coin = String(body.coin || "").trim().toUpperCase();
      const network = String(body.network || "").trim();
      const transactionHash = String(body.transactionHash || "").trim();
      if (!coin || !network || !transactionHash) {
        return NextResponse.json({ message: "Crypto, network, and transaction hash are required" }, { status: 400 });
      }
      if (transactionHash.length > 180) {
        return NextResponse.json({ message: "Transaction hash is invalid" }, { status: 400 });
      }
      const configuredAddress = paymentSettings?.cryptoAddresses?.[coin]?.[network];
      if (paymentSettings?.cryptoAddressesVerified !== true || typeof configuredAddress !== "string" || !isValidCryptoAddress(network, configuredAddress, coin)) {
        return NextResponse.json({ message: "This crypto network is not verified and enabled by the administrator" }, { status: 400 });
      }
      cryptoTransactionHash = transactionHash.toLowerCase();
      assetQuantity = amount;
      originalAmount = amount;
      originalCurrency = coin;
      try {
        const quote = await getAssetUsdQuote(coin);
        unitPriceUsd = quote.priceUsd;
        priceQuotedAt = quote.quotedAt;
      } catch {
        unitPriceUsd = undefined;
        priceQuotedAt = undefined;
      }
      details = `Crypto deposit of ${amount} ${coin} via ${network}; transaction ${transactionHash}`;
    }

    try {
      const transaction = await Transaction.create({
        user: user._id,
        userName: user.fullName,
        userEmail: user.email,
        userAccountNumber: user.accountNumber,
        type: "Deposit",
        amount: method === "giftcard"
          ? 0
          : method === "crypto"
            ? (unitPriceUsd && assetQuantity ? Math.round(assetQuantity * unitPriceUsd * 100) / 100 : 0)
            : amount,
        assetQuantity: method === "crypto" ? assetQuantity : undefined,
        unitPriceUsd,
        priceQuotedAt,
        originalAmount: method === "giftcard" || method === "crypto" ? (originalAmount ?? amount) : undefined,
        originalCurrency: method === "giftcard" || method === "crypto" ? (originalCurrency || (method === "giftcard" ? "USD" : coin)) : undefined,
        giftCardBrand,
        giftCardRegion,
        giftCardType,
        giftCardCodeEncrypted,
        giftCardProofFileId,
        paymentMethod: method,
        paymentReference: paymentReference || undefined,
        paymentReferenceKey,
        giftCardCodeKey,
        cryptoTransactionHash,
        status: "Pending",
        coin,
        network: method === "crypto" ? String(body.network).trim() : undefined,
        reference: makeReference(),
        details,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      user.transactions = user.transactions || [];
      user.transactions.push(transaction._id);
      await user.save();

      return NextResponse.json({
        message: "Deposit request submitted for review",
        transactionId: transaction._id,
        status: transaction.status,
      }, { status: 201 });
    } catch (error: any) {
      if (error?.code === 11000) {
        return NextResponse.json({ message: "This payment reference or transaction hash has already been submitted" }, { status: 409 });
      }
      throw error;
    }
  } catch (error) {
    console.error("Deposit request error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
