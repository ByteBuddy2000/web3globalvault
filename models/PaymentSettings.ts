import mongoose, { Schema } from "mongoose";

const PaymentSettingsSchema = new Schema(
  {
    bank: {
      bankName: { type: String, default: "" },
      accountName: { type: String, default: "" },
      accountNumber: { type: String, default: "" },
      routingNumber: { type: String, default: "" },
      instructions: { type: String, default: "" },
    },
    card: {
      paymentLink: { type: String, default: "" },
      instructions: { type: String, default: "" },
    },
    paypal: {
      email: { type: String, default: "" },
      link: { type: String, default: "" },
      instructions: { type: String, default: "" },
    },
    giftcard: {
      recipient: { type: String, default: "" },
      instructions: { type: String, default: "" },
    },
    cashapp: {
      tag: { type: String, default: "" },
      instructions: { type: String, default: "" },
    },
    cryptoAddresses: { type: Schema.Types.Mixed, default: {} },
    cryptoAddressesVerified: { type: Boolean, default: false },
    giftCardRates: { type: Schema.Types.Mixed, default: { USD: 1 } },
    giftCardFeePercent: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.PaymentSettings || mongoose.model("PaymentSettings", PaymentSettingsSchema);
