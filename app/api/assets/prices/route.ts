import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Asset from "@/models/Asset";
import { getAssetUsdQuotes } from "@/lib/assetPricing";

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const user = await User.findOne({ email: token.email }).select("_id");
    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    const assets = await Asset.find({ user: user._id }).select("symbol quantity");
    const heldAssets = assets.filter((asset) => Number(asset.quantity ?? 0) > 0);
    const { quotes, unavailable } = await getAssetUsdQuotes(
      heldAssets.map((asset) => asset.symbol || "")
    );
    const priceUnavailableSymbols = [...new Set(
      heldAssets
        .filter((asset) => {
          const symbol = String(asset.symbol || "").trim().toUpperCase();
          return !symbol || !quotes[symbol];
        })
        .map((asset) => String(asset.symbol || "(missing asset symbol)").trim().toUpperCase())
    )];

    const response: {
      quotes: Record<string, number>;
      priceUnavailableSymbols: string[];
      totalBalance?: number;
    } = {
      quotes: Object.fromEntries(
        Object.entries(quotes).map(([symbol, quote]) => [symbol, quote.priceUsd])
      ),
      priceUnavailableSymbols,
    };

    const url = new URL(req.url);
    if (url.searchParams.get("summary") === "1") {
      const total = heldAssets.reduce((sum, asset) => {
        const symbol = String(asset.symbol || "").trim().toUpperCase();
        return sum + Number(asset.quantity ?? 0) * (quotes[symbol]?.priceUsd ?? 0);
      }, 0);
      response.totalBalance = Number(total.toFixed(2));
    }

    for (const symbol of Object.keys(unavailable)) {
      console.error(`Asset price unavailable for ${symbol}`);
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Asset prices API error:", error);
    return NextResponse.json({ message: "Failed to fetch asset prices" }, { status: 500 });
  }
}
