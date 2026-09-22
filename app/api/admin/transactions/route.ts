import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import Asset from "@/models/Asset";
import User from "@/models/User";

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

    const transactions = await Transaction.find(filter).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ transactions });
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

    if (!transactionId || !["Pending", "Completed", "Approved", "Declined", "Failed"].includes(status)) {
      return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
    }

    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return NextResponse.json({ message: "Transaction not found" }, { status: 404 });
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
      const user = await User.findById(transaction.user);
      if (!user) return NextResponse.json({ message: "Deposit user not found" }, { status: 404 });

      const symbol = (transaction.coin || "USD").toUpperCase();
      let asset = await Asset.findOne({ user: user._id, symbol });
      if (asset) {
        asset.quantity = (asset.quantity || 0) + transaction.amount;
        await asset.save();
      } else {
        asset = await Asset.create({
          user: user._id,
          type: symbol === "USD" ? "Cash" : "Crypto",
          symbol,
          name: symbol === "USD" ? "US Dollar" : symbol,
          quantity: transaction.amount,
          price: symbol === "USD" ? 1 : 0,
        });
        user.assets = user.assets || [];
        user.assets.push(asset._id);
        await user.save();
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
