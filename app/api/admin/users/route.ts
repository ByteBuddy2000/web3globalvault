import { NextResponse, NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Asset from "@/models/Asset";
import Transaction from "@/models/Transaction";
import { getAssetUsdQuote } from "@/lib/assetPricing";

// Admin endpoints: GET -> list users (supports search + pagination), POST -> top-up balance (creates Transaction), DELETE -> remove user
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const limit = Math.min(200, Math.max(10, Number(url.searchParams.get("limit") || 20)));

    const filter: any = {};
    if (q) {
      const regex = new RegExp(q.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&"), "i");
      filter.$or = [
        { fullName: regex },
        { email: regex },
        { accountNumber: regex },
      ];
    }

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select("fullName email accountNumber balance role accountStatus kycVerified profileImage")
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return NextResponse.json({ users, meta: { total, page, limit } });
  } catch (err) {
    console.error("Admin users GET error:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { userId, assetId, amount } = await req.json();
    if (!userId || !assetId || typeof amount !== "number") {
      return NextResponse.json({ message: "Missing fields" }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ message: "Amount must be a positive number" }, { status: 400 });
    }

    const user = await User.findById(userId);
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    const asset = await Asset.findOne({ _id: assetId, user: user._id });
    if (!asset) return NextResponse.json({ message: "Asset not found" }, { status: 404 });

    let quote;
    try {
      quote = await getAssetUsdQuote(asset.symbol || "", { refresh: true });
    } catch (error) {
      console.error("Admin top-up price quote error:", error);
      return NextResponse.json(
        { message: `Could not get a reliable USD price for ${asset.symbol || "this asset"}. No funds were credited.` },
        { status: 503 }
      );
    }

    const usdValue = Number((amount * quote.priceUsd).toFixed(8));
    if (!Number.isFinite(usdValue) || usdValue <= 0) {
      return NextResponse.json({ message: "Top-up USD value is invalid" }, { status: 400 });
    }

    const reference = `GlobalVault-credit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const session = await mongoose.startSession();
    let result;
    try {
      result = await session.withTransaction(async () => {
        const updatedAsset = await Asset.findOneAndUpdate(
          { _id: assetId, user: user._id },
          { $inc: { quantity: amount } },
          { new: true, session }
        );
        if (!updatedAsset) {
          throw new Error("Asset not found");
        }

        const [transaction] = await Transaction.create(
          [{
            user: user._id,
            type: "Deposit",
            amount: usdValue,
            status: "Completed",
            depositCredited: true,
            paymentMethod: "admin_top_up",
            reference,
            coin: quote.symbol,
            assetQuantity: amount,
            unitPriceUsd: quote.priceUsd,
            priceQuotedAt: quote.quotedAt,
            details: `Admin top-up: ${amount} ${quote.symbol} at $${quote.priceUsd} per ${quote.symbol}; value $${usdValue} USD`,
          }],
          { session }
        );

        const userUpdate = await User.updateOne(
          { _id: user._id },
          { $push: { transactions: transaction._id } },
          { session }
        );
        if (userUpdate.matchedCount !== 1) {
          throw new Error("Top-up user could not be updated");
        }

        return { updatedAsset, transaction };
      });
    } finally {
      await session.endSession();
    }
    if (!result) {
      throw new Error("Admin top-up transaction did not complete");
    }

    return NextResponse.json({
      message: `Topped up ${amount} ${quote.symbol} (about $${usdValue} USD) for user`,
      asset: { id: result.updatedAsset._id, symbol: result.updatedAsset.symbol, quantity: result.updatedAsset.quantity },
      usdValue,
      unitPriceUsd: quote.priceUsd,
      priceQuotedAt: quote.quotedAt,
      txId: result.transaction._id,
    });
  } catch (err) {
    console.error("Admin users POST error:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("id");
    if (!userId) return NextResponse.json({ message: "Missing id" }, { status: 400 });

    const user = await User.findById(userId);
    if (!user) return NextResponse.json({ message: "User not found" }, { status: 404 });

    await user.deleteOne();
    return NextResponse.json({ message: "User removed" });
  } catch (err) {
    console.error("Admin users DELETE error:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
