import { NextResponse, NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Asset from "@/models/Asset";
import { getAssetUsdQuotes } from "@/lib/assetPricing";

const normalizeSymbol = (s?: string) =>
  s?.trim().toUpperCase();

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

    const url = new URL(req.url);
    const isSummary =
      url.searchParams.get("summary") === "1" ||
      url.searchParams.get("summary") === "true";

    const symbols = assets
      .map(a => normalizeSymbol(a.symbol))
      .filter(Boolean) as string[];
    const { quotes, unavailable } = await getAssetUsdQuotes(symbols);
    for (const symbol of Object.keys(unavailable)) {
      console.error(`Asset price unavailable for ${symbol}`);
    }
    const priceUnavailableSymbols = [...new Set(
      assets
        .filter((asset) => Number(asset.quantity ?? 0) > 0)
        .map((asset) => normalizeSymbol(asset.symbol))
        .filter((symbol) => !symbol || unavailable[symbol] || !quotes[symbol])
        .map((symbol) => symbol || "(missing asset symbol)")
    )];

    /* ===== SUMMARY MODE ===== */
    if (isSummary) {
      const total = assets.reduce((acc, asset: any) => {
        const symbol = normalizeSymbol(asset.symbol);
        const qty = Number(asset.quantity ?? 0);
        const price = symbol ? (quotes[symbol]?.priceUsd ?? 0) : 0;

        return acc + qty * price;
      }, 0);

      return NextResponse.json({
        totalBalance: Number(total.toFixed(2)),
        priceUnavailableSymbols,
      });
    }

    /* ===== FULL ASSETS MODE ===== */
    const assetsWithPrices = assets.map(asset => {
      const symbol = normalizeSymbol(asset.symbol);
      const price = symbol ? (quotes[symbol]?.priceUsd ?? 0) : 0;

      return {
        ...asset.toObject(),
        livePrice: price,
        priceUnavailable: !symbol || !quotes[symbol],
      };
    });

    return NextResponse.json({ assets: assetsWithPrices });
  } catch (error) {
    console.error("Assets API error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
