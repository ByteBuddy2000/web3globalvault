import { NextResponse, NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Asset from "@/models/Asset";

/* ============================
   API HANDLER
============================ */
export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const user = await User.findOne({ email: token.email });
    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    const assets = await Asset.find({ user: user._id });

    const assetsForClient = assets.map((asset) => ({
      ...asset.toObject(),
      livePrice: null,
      pricePending: Number(asset.quantity ?? 0) > 0,
    }));

    return NextResponse.json({ assets: assetsForClient });
  } catch (error) {
    console.error("Assets API error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
