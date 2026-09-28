import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Transaction from "@/models/Transaction";

const METHODS = ["bank", "card", "paypal", "giftcard", "cashapp", "crypto"] as const;
type DepositMethod = (typeof METHODS)[number];

function makeReference() {
  return `DEP-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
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

    if (!METHODS.includes(method) || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ message: "Invalid deposit method or amount" }, { status: 400 });
    }

    let coin = "USD";
    let details = "";

    if (method === "bank") {
      const bankName = String(body.bankName || "").trim();
      const accountNumber = String(body.accountNumber || "").trim();
      if (!bankName || !/^\d{10,}$/.test(accountNumber)) {
        return NextResponse.json({ message: "Valid bank details are required" }, { status: 400 });
      }
      details = `Bank deposit of $${amount.toLocaleString()} from ${bankName} (account ****${accountNumber.slice(-4)})`;
    }

    if (method === "card") {
      const cardNumber = String(body.cardNumber || "").replace(/\s/g, "");
      const cardExpiry = String(body.cardExpiry || "");
      const cardCVV = String(body.cardCVV || "");
      if (!/^\d{16}$/.test(cardNumber) || !/^\d{2}\/\d{2}$/.test(cardExpiry) || !/^\d{3}$/.test(cardCVV)) {
        return NextResponse.json({ message: "Valid card details are required" }, { status: 400 });
      }
      details = `Card deposit of $${amount.toLocaleString()} (card ending ${cardNumber.slice(-4)})`;
    }

    if (method === "paypal") {
      const paypalEmail = String(body.paypalEmail || body.paypal || "").trim();
      const paypalLink = String(body.paypalLink || "").trim();
      if (!paypalEmail && !paypalLink) {
        return NextResponse.json({ message: "PayPal email or link is required" }, { status: 400 });
      }
      details = `PayPal deposit of $${amount.toLocaleString()} to ${paypalEmail || paypalLink}`;
    }

    if (method === "giftcard") {
      const giftCardCode = String(body.giftCardCode || body.giftcardCode || "").trim();
      if (!giftCardCode) {
        return NextResponse.json({ message: "Gift card code is required" }, { status: 400 });
      }
      details = `Gift card deposit of $${amount.toLocaleString()} using code ${giftCardCode}`;
    }

    if (method === "cashapp") {
      const cashAppTag = String(body.cashAppTag || body.cashappTag || "").trim();
      if (!cashAppTag) {
        return NextResponse.json({ message: "Cash App tag is required" }, { status: 400 });
      }
      details = `Cash App deposit of $${amount.toLocaleString()} to ${cashAppTag}`;
    }

    if (method === "crypto") {
      coin = String(body.coin || "").trim().toUpperCase();
      const network = String(body.network || "").trim();
      const transactionHash = String(body.transactionHash || "").trim();
      if (!coin || !network || !transactionHash) {
        return NextResponse.json({ message: "Crypto, network, and transaction hash are required" }, { status: 400 });
      }
      details = `Crypto deposit of ${amount} ${coin} via ${network}; transaction ${transactionHash}`;
    }

    const transaction = await Transaction.create({
      user: user._id,
      type: "Deposit",
      amount,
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
  } catch (error) {
    console.error("Deposit request error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
