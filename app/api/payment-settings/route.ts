import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import PaymentSettings from "@/models/PaymentSettings";
import { isValidCryptoAddress } from "@/lib/cryptoAddressValidation";

const DEFAULT_SETTINGS = {
  bank: {
    bankName: "",
    accountName: "",
    accountNumber: "",
    routingNumber: "",
    instructions: "",
  },
  card: {
    paymentLink: "",
    instructions: "",
  },
  paypal: {
    email: "",
    link: "",
    instructions: "",
  },
  giftcard: {
    recipient: "",
    instructions: "",
  },
  cashapp: {
    tag: "",
    instructions: "",
  },
  cryptoAddresses: {},
  cryptoAddressesVerified: false,
  giftCardRates: { USD: 1 },
  giftCardFeePercent: 0,
};

function normalizeSettings(input: any) {
  const safe = input && typeof input === "object" ? input : {};
  return {
    bank: { ...DEFAULT_SETTINGS.bank, ...(safe.bank || {}) },
    card: { ...DEFAULT_SETTINGS.card, ...(safe.card || {}) },
    paypal: { ...DEFAULT_SETTINGS.paypal, ...(safe.paypal || {}) },
    giftcard: { ...DEFAULT_SETTINGS.giftcard, ...(safe.giftcard || {}) },
    cashapp: { ...DEFAULT_SETTINGS.cashapp, ...(safe.cashapp || {}) },
    cryptoAddresses: safe.cryptoAddresses && typeof safe.cryptoAddresses === "object" ? safe.cryptoAddresses : {},
    cryptoAddressesVerified: safe.cryptoAddressesVerified === true,
    giftCardRates: safe.giftCardRates && typeof safe.giftCardRates === "object" ? safe.giftCardRates : { USD: 1 },
    giftCardFeePercent: Number.isFinite(Number(safe.giftCardFeePercent)) ? Math.min(100, Math.max(0, Number(safe.giftCardFeePercent))) : 0,
  };
}

export async function GET() {
  try {
    await connectDB();
    const settingsDoc = await PaymentSettings.findOne().lean();
    const settings = settingsDoc ? normalizeSettings(settingsDoc) : DEFAULT_SETTINGS;
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Payment settings GET error:", error);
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

    const body = await req.json();
    const settings = normalizeSettings(body?.settings || body || {});
    if (Number(settings.giftCardRates.USD) !== 1 || Number(settings.giftCardFeePercent) >= 100) {
      return NextResponse.json({ message: "USD rate must equal 1 and gift-card fee must be less than 100%" }, { status: 400 });
    }
    if (settings.cryptoAddressesVerified) {
      const entries = Object.entries(settings.cryptoAddresses as Record<string, Record<string, unknown>>);
      if (!entries.length) {
        return NextResponse.json({ message: "Add crypto addresses before marking them verified" }, { status: 400 });
      }
      for (const [coin, networks] of entries) {
        for (const [network, rawAddress] of Object.entries(networks || {})) {
          if (typeof rawAddress !== "string" || !isValidCryptoAddress(network, rawAddress, coin)) {
            return NextResponse.json({ message: `Invalid or unsupported ${coin} address for ${network}` }, { status: 400 });
          }
        }
      }
    }

    const doc = await PaymentSettings.findOneAndUpdate(
      {},
      settings,
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json({ message: "Payment settings saved", settings: doc || settings });
  } catch (error) {
    console.error("Payment settings POST error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
