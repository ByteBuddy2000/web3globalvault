import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import connectDB from "@/lib/mongodb";
import PaymentSettings from "@/models/PaymentSettings";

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
