"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CreditCard, Banknote, Bitcoin, Copy, Check, Gift, Wallet, Smartphone } from "lucide-react";
import QRCode from "qrcode";
import { KYCGuard } from "@/components/KYCGuard";

type PaymentSettings = {
  bank: { bankName: string; accountName: string; accountNumber: string; routingNumber: string; instructions: string };
  card: { paymentLink: string; instructions: string };
  paypal: { email: string; link: string; instructions: string };
  giftcard: { recipient: string; instructions: string };
  cashapp: { tag: string; instructions: string };
  cryptoAddresses: Record<string, Record<string, string>>;
  cryptoAddressesVerified: boolean;
};

const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  bank: { bankName: "", accountName: "", accountNumber: "", routingNumber: "", instructions: "" },
  card: { paymentLink: "", instructions: "" },
  paypal: { email: "", link: "", instructions: "" },
  giftcard: { recipient: "", instructions: "" },
  cashapp: { tag: "", instructions: "" },
  cryptoAddresses: {},
  cryptoAddressesVerified: false,
};

function deepMergeSettings(base: PaymentSettings, incoming: Partial<PaymentSettings> | null | undefined): PaymentSettings {
  if (!incoming) return base;
  return {
    bank: { ...base.bank, ...incoming.bank },
    card: { ...base.card, ...incoming.card },
    paypal: { ...base.paypal, ...incoming.paypal },
    giftcard: { ...base.giftcard, ...incoming.giftcard },
    cashapp: { ...base.cashapp, ...incoming.cashapp },
    cryptoAddresses: { ...base.cryptoAddresses, ...(incoming.cryptoAddresses || {}) },
    cryptoAddressesVerified: incoming.cryptoAddressesVerified === true,
  };
}


function DepositContent() {
  const [depositMethod, setDepositMethod] = useState("bank");
  const [crypto, setCrypto] = useState("BTC");
  const [network, setNetwork] = useState("Bitcoin");
  const [copied, setCopied] = useState(false);
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(true);

 
  const [bankAmount, setBankAmount] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAcct, setBankAcct] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [bankError, setBankError] = useState("");

  const [cardAmount, setCardAmount] = useState("");
  const [cardReference, setCardReference] = useState("");
  const [cardError, setCardError] = useState("");

  const [paypalAmount, setPaypalAmount] = useState("");
  const [paypalReference, setPaypalReference] = useState("");
  const [giftCardAmount, setGiftCardAmount] = useState("");
  const [giftCardBrand, setGiftCardBrand] = useState("Amazon");
  const [giftCardRegion, setGiftCardRegion] = useState("United States");
  const [giftCardCurrency, setGiftCardCurrency] = useState("USD");
  const [giftCardType, setGiftCardType] = useState("digital");
  const [giftCardCode, setGiftCardCode] = useState("");
  const [giftCardReference, setGiftCardReference] = useState("");
  const [giftCardProof, setGiftCardProof] = useState<File | null>(null);
  const [cashAppAmount, setCashAppAmount] = useState("");
  const [cashAppReference, setCashAppReference] = useState("");

  const [cryptoAmount, setCryptoAmount] = useState("");
  const [transactionHash, setTransactionHash] = useState("");
  const [cryptoError, setCryptoError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [qrCode, setQrCode] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/payment-settings", { cache: "no-store" });
        const data = await res.json();
        setSettings(deepMergeSettings(DEFAULT_PAYMENT_SETTINGS, data?.settings || {}));
      } catch (err) {
        console.error("Failed to load payment settings", err);
      } finally {
        setLoadingSettings(false);
      }
    };

    fetchSettings();
  }, []);

  const cryptoAddresses = settings.cryptoAddresses || DEFAULT_PAYMENT_SETTINGS.cryptoAddresses;
  const networks = Object.keys(cryptoAddresses[crypto] || {});
  const selectedAddress = cryptoAddresses[crypto]?.[network] || "";

  useEffect(() => {
    const generateQR = async () => {
      try {
        if (!selectedAddress) { setQrCode(null); return; }
        const qrDataUrl = await QRCode.toDataURL(selectedAddress, {
          errorCorrectionLevel: "H",
          type: "image/png",
          margin: 1,
          width: 300,
          color: { dark: "#000000", light: "#FFFFFF" },
        });
        setQrCode(qrDataUrl);
      } catch (err) {
        console.error("QR generation error:", err);
        setCryptoError("Failed to generate QR code");
      }
    };

    generateQR();
  }, [selectedAddress]);

  const validateBank = () => {
    if (!bankAmount || Number(bankAmount) <= 0) {
      setBankError("Enter a valid amount.");
      return false;
    }
    if (!bankName.trim()) {
      setBankError("Bank name is required.");
      return false;
    }
    if (!/^\d{10,}$/.test(bankAcct)) {
      setBankError("Enter a valid account number.");
      return false;
    }
    setBankError("");
    return true;
  };

  const validateCard = () => {
    if (!cardAmount || !Number.isFinite(Number(cardAmount)) || Number(cardAmount) <= 0) {
      setCardError("Enter a valid amount.");
      return false;
    }
    if (!settings.card.paymentLink) {
      setCardError("Card payments are not configured yet. Please choose another method or contact support.");
      return false;
    }
    if (!cardReference.trim()) {
      setCardError("Enter the payment reference after completing checkout.");
      return false;
    }
    setCardError("");
    return true;
  };

  const submitDeposit = async (payload: Record<string, string>) => {
    setSubmitting(true);
    setNotice("");
    try {
      const res = await fetch("/api/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Deposit submission failed");
      setNotice(`Deposit submitted for verification. Reference: ${data.transactionId || data.reference || "created"}`);
      setBankAmount("");
      setBankName("");
      setBankAcct("");
      setBankReference("");
      setCardAmount("");
      setCardReference("");
      setPaypalAmount("");
      setPaypalReference("");
      setGiftCardAmount("");
      setGiftCardCode("");
      setGiftCardReference("");
      setGiftCardProof(null);
      setCashAppAmount("");
      setCashAppReference("");
      setCryptoAmount("");
      setTransactionHash("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Deposit submission failed";
      setNotice(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBankSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (validateBank()) {
      if (!bankReference.trim()) { setBankError("Enter your transfer receipt/reference."); return; }
      await submitDeposit({ method: "bank", amount: bankAmount, bankName, accountNumber: bankAcct, paymentReference: bankReference });
    }
  };

  const handleCardSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (validateCard()) {
      await submitDeposit({ method: "card", amount: cardAmount, paymentReference: cardReference });
    }
  };

  const handlePaypalSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!paypalAmount || Number(paypalAmount) <= 0) {
      setNotice("Enter a valid amount for PayPal deposit.");
      return;
    }
    if (!paypalReference.trim()) { setNotice("Enter your PayPal transaction reference."); return; }
    await submitDeposit({ method: "paypal", amount: paypalAmount, paymentReference: paypalReference });
  };

  const handleGiftCardSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!giftCardAmount || !Number.isFinite(Number(giftCardAmount)) || Number(giftCardAmount) <= 0 || !giftCardCode.trim() || !giftCardReference.trim() || !giftCardProof) {
      setNotice("Enter the card value, code, receipt reference, and proof of purchase.");
      return;
    }
    setSubmitting(true);
    setNotice("");
    try {
      const formData = new FormData();
      formData.set("proof", giftCardProof);
      const uploadResponse = await fetch("/api/deposits/proof", { method: "POST", body: formData });
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok) throw new Error(uploadResult.message || "Proof upload failed");
      setSubmitting(false);
      await submitDeposit({ method: "giftcard", amount: giftCardAmount, giftCardBrand, giftCardRegion, giftCardCurrency, giftCardType, giftCardCode: giftCardCode.trim(), paymentReference: giftCardReference.trim(), giftCardProofFileId: uploadResult.fileId });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Proof upload failed");
      setSubmitting(false);
    }
  };

  const handleCashAppSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cashAppAmount || Number(cashAppAmount) <= 0) {
      setNotice("Enter a valid amount for Cash App deposit.");
      return;
    }
    if (!cashAppReference.trim()) { setNotice("Enter your Cash App transaction reference."); return; }
    await submitDeposit({ method: "cashapp", amount: cashAppAmount, paymentReference: cashAppReference });
  };

  const handleCryptoSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cryptoAmount || Number(cryptoAmount) <= 0 || !transactionHash.trim()) {
      setCryptoError("Enter the amount and blockchain transaction hash.");
      return;
    }
    setCryptoError("");
    await submitDeposit({ method: "crypto", amount: cryptoAmount, coin: crypto, network, transactionHash });
  };

  const handleCopy = async () => {
    if (!selectedAddress) return;
    await navigator.clipboard.writeText(selectedAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const methodOptions = [
    { method: "bank", fullLabel: "Bank Deposit", icon: <Banknote className="w-4 h-4 shrink-0" /> },
    { method: "card", fullLabel: "Card Payment", icon: <CreditCard className="w-4 h-4 shrink-0" /> },
    { method: "paypal", fullLabel: "PayPal", icon: <Wallet className="w-4 h-4 shrink-0" /> },
    { method: "giftcard", fullLabel: "Gift Card", icon: <Gift className="w-4 h-4 shrink-0" /> },
    { method: "cashapp", fullLabel: "Cash App", icon: <Smartphone className="w-4 h-4 shrink-0" /> },
    { method: "crypto", fullLabel: "Crypto", icon: <Bitcoin className="w-4 h-4 shrink-0" />, disabled: !settings.cryptoAddressesVerified || Object.keys(cryptoAddresses).length === 0 },
  ];

  return (
    <div className="min-h-screen w-full px-4 py-8 sm:p-6 max-w-4xl mx-auto flex flex-col justify-center">
      <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold text-accent mb-2">Deposit Funds</h2>
        <p className="text-text-200 text-sm sm:text-base">Select your preferred method to deposit into your account.</p>
        {notice && <p className="mt-3 text-sm text-accent">{notice}</p>}
      </div>

      <div className="max-w-3xl mx-auto w-full grid grid-cols-2 gap-2 sm:flex sm:justify-center sm:gap-4 mb-6 sm:mb-8">
        {methodOptions.map(({ method, fullLabel, icon, disabled }) => (
          <button
            key={method}
            onClick={() => !disabled && setDepositMethod(method)}
            disabled={disabled}
            title={disabled ? "Crypto deposits are unavailable until administrators verify wallet addresses" : undefined}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 py-2.5 sm:px-4 border rounded-lg shadow text-xs sm:text-sm transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed ${
              depositMethod === method ? "btn-primary" : "bg-surface-300 text-text-200 hover:bg-surface-400 border border-white/10"
            }`}
          >
            {icon}
            <span>{fullLabel}</span>
          </button>
        ))}
      </div>

      <div className="max-w-3xl mx-auto w-full bg-surface-200 p-4 sm:p-6 rounded-xl border border-white/10 shadow-xl">
        {loadingSettings ? (
          <div className="text-center text-text-200 py-6">Loading payment details...</div>
        ) : depositMethod === "bank" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Bank Deposit</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-2">
              {settings.bank.bankName && <div><span className="text-text-300">Bank:</span> {settings.bank.bankName}</div>}
              {settings.bank.accountName && <div><span className="text-text-300">Account Name:</span> {settings.bank.accountName}</div>}
              {settings.bank.accountNumber && <div><span className="text-text-300">Account Number:</span> {settings.bank.accountNumber}</div>}
              {settings.bank.routingNumber && <div><span className="text-text-300">Routing:</span> {settings.bank.routingNumber}</div>}
              {settings.bank.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.bank.instructions}</div>}
            </div>
            <form className="space-y-5 sm:space-y-6" onSubmit={handleBankSubmit}>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input required min="0.01" step="0.01" type="number" value={bankAmount} onChange={(e) => setBankAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Bank Name</label><input required type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter bank name" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Account Number</label><input required type="text" value={bankAcct} onChange={(e) => setBankAcct(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter account number" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Transfer Receipt / Reference</label><input required type="text" value={bankReference} onChange={(e) => setBankReference(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter transfer reference" /></div>{bankError && <div className="text-danger-400 text-sm mb-2">{bankError}</div>}
              <button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Deposit"}</button>
            </form>
          </>
        )}

        {depositMethod === "card" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Card Payment</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-3">
              {settings.card.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.card.instructions}</div>}
              {settings.card.paymentLink ? (
                <a href={settings.card.paymentLink} target="_blank" rel="noopener noreferrer" className="inline-flex btn-primary px-4 py-2 rounded-lg">Open secure payment checkout</a>
              ) : <p className="text-amber-300">Card checkout has not been configured by the administrator.</p>}
              <p className="text-text-200 text-xs">Complete payment through the secure payment provider, then enter the transaction reference below. Do not enter your card number or CVV on this page.</p>
            </div>
            <form className="space-y-5 sm:space-y-6" onSubmit={handleCardSubmit}>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input required min="0.01" step="0.01" type="number" value={cardAmount} onChange={(e) => setCardAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Payment Reference</label><input required type="text" value={cardReference} onChange={(e) => setCardReference(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Reference from your payment receipt" /></div>
              {cardError && <div className="text-danger-400 text-sm">{cardError}</div>}
              <button disabled={submitting || !settings.card.paymentLink} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Card Deposit"}</button>
            </form>
          </>
        )}

        {depositMethod === "paypal" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">PayPal Deposit</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-2">
              {settings.paypal.email && <div><span className="text-text-300">PayPal Email:</span> {settings.paypal.email}</div>}
              {settings.paypal.link && <div><span className="text-text-300">PayPal Link:</span> <a href={settings.paypal.link} target="_blank" rel="noreferrer" className="text-accent break-all">{settings.paypal.link}</a></div>}
              {settings.paypal.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.paypal.instructions}</div>}
            </div>
            <form className="space-y-5" onSubmit={handlePaypalSubmit}><div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input required min="0.01" step="0.01" type="number" value={paypalAmount} onChange={(e) => setPaypalAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div><div><label className="block text-sm font-semibold text-text-100 mb-2">PayPal Transaction Reference</label><input required type="text" value={paypalReference} onChange={(e) => setPaypalReference(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter PayPal receipt / transaction ID" /></div><button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit PayPal Deposit"}</button></form>
          </>
        )}

        {depositMethod === "giftcard" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Gift Card Deposit</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-2">
              {settings.giftcard.recipient && <div><span className="text-text-300">Gift Card Recipient:</span> {settings.giftcard.recipient}</div>}
              {settings.giftcard.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.giftcard.instructions}</div>}
              <p className="text-text-200 text-xs">Submit only gift cards you own and that are eligible under the platform's terms. Deposits remain pending until verification.</p>
            </div>
            <form className="space-y-5" onSubmit={handleGiftCardSubmit}>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Gift Card Brand</label><select required value={giftCardBrand} onChange={(e) => setGiftCardBrand(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base">{["Amazon", "Apple / iTunes", "Google Play", "Steam", "Razer Gold", "PlayStation", "Xbox", "Other"].map((brand) => <option key={brand} value={brand}>{brand}</option>)}</select></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block text-sm font-semibold text-text-100 mb-2">Country / Region</label><select required value={giftCardRegion} onChange={(e) => setGiftCardRegion(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base">{["United States", "United Kingdom", "Canada", "Germany", "Nigeria", "Other"].map((region) => <option key={region} value={region}>{region}</option>)}</select></div>
                <div><label className="block text-sm font-semibold text-text-100 mb-2">Card Currency</label><select required value={giftCardCurrency} onChange={(e) => setGiftCardCurrency(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base">{["USD", "GBP", "EUR", "CAD"].map((currency) => <option key={currency} value={currency}>{currency}</option>)}</select></div>
              </div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Card Format</label><select required value={giftCardType} onChange={(e) => setGiftCardType(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base"><option value="digital">Digital code / e-code</option><option value="physical">Physical gift card</option></select></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Original Card Value</label><input required min="0.01" step="0.01" type="number" value={giftCardAmount} onChange={(e) => setGiftCardAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter value printed on card" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Gift Card Code / Identifier</label><input required type="password" autoComplete="off" value={giftCardCode} onChange={(e) => setGiftCardCode(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter code in the secure form" /><p className="text-text-300 text-xs mt-1">Codes are sensitive. The backend must protect them, avoid logging them, and restrict access to authorized reviewers.</p></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Receipt / Order Reference</label><input required type="text" value={giftCardReference} onChange={(e) => setGiftCardReference(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Purchase receipt or order ID" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Proof of Purchase</label><input required type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setGiftCardProof(e.target.files?.[0] || null)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg text-sm" /><p className="text-text-300 text-xs mt-1">JPG, PNG, WebP, or PDF, maximum 5 MB.</p></div>
              <button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Gift Card Deposit"}</button>
            </form>
          </>
        )}

        {depositMethod === "cashapp" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Cash App Deposit</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-2">
              {settings.cashapp.tag && <div><span className="text-text-300">Cash App Tag:</span> {settings.cashapp.tag}</div>}
              {settings.cashapp.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.cashapp.instructions}</div>}
            </div>
            <form className="space-y-5" onSubmit={handleCashAppSubmit}><div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input required min="0.01" step="0.01" type="number" value={cashAppAmount} onChange={(e) => setCashAppAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div><div><label className="block text-sm font-semibold text-text-100 mb-2">Cash App Transaction Reference</label><input required type="text" value={cashAppReference} onChange={(e) => setCashAppReference(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter payment receipt / transaction ID" /></div><button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Cash App Deposit"}</button></form>
          </>
        )}

        {depositMethod === "crypto" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Crypto Deposit</h3>
            <div className="flex flex-wrap gap-2 sm:gap-3 mb-6">
              {Object.keys(cryptoAddresses).map((c) => (
                <button key={c} onClick={() => { setCrypto(c); setNetwork(Object.keys(cryptoAddresses[c] || {})[0] || ""); }} className={`px-3 sm:px-4 py-2 rounded-lg font-semibold text-sm transition-all ${crypto === c ? "btn-primary" : "bg-surface-300 text-text-200 hover:bg-surface-400"}`}>
                  {c}
                </button>
              ))}
            </div>
            <div className="mb-6"><label className="block text-sm font-semibold text-text-100 mb-2">Select Network</label><select value={network} onChange={(e) => setNetwork(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base">{networks.map((net) => (<option key={net} value={net}>{net}</option>))}</select></div>
            <div className="bg-surface-300 px-4 py-4 rounded-lg flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6 border border-white/10"><span className="font-mono text-xs sm:text-base font-semibold text-accent break-all">{selectedAddress || "No address set yet"}</span><button onClick={handleCopy} className="flex items-center justify-center gap-1 text-xs btn-primary px-3 py-2 rounded transition self-start sm:self-auto shrink-0" disabled={!selectedAddress}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? "Copied" : "Copy"}</button></div>
            <form className="space-y-5" onSubmit={handleCryptoSubmit}><div><label className="block text-sm font-semibold text-text-100 mb-2">Amount ({crypto})</label><input required min="0.00000001" step="any" type="number" value={cryptoAmount} onChange={(e) => setCryptoAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder={`Amount of ${crypto} sent`} /></div><div><label className="block text-sm font-semibold text-text-100 mb-2">Blockchain Transaction Hash</label><input required type="text" value={transactionHash} onChange={(e) => setTransactionHash(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Paste transaction hash" /></div>{cryptoError && <div className="text-danger-400 text-sm">{cryptoError}</div>}<button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Crypto Deposit"}</button></form>
            <div className="text-center mt-6">{qrCode ? <img src={qrCode} alt={`${crypto} QR Code`} className="mx-auto w-36 h-36 sm:w-44 sm:h-44 mb-4 rounded border border-white/10 shadow" /> : <p className="text-amber-300 text-sm mb-4">QR code unavailable for this address.</p>}<p className="text-text-200 text-xs sm:text-sm px-2">Confirm the coin and network before sending. Deposits are credited after the transaction is verified on-chain.</p></div>
          </>
        )}o
      </div>
    </div>
  );
}

export default function DepositPage() {
  return (
    <div className="flex min-h-screen text-white justify-center items-center">
      <KYCGuard requiredFor="make deposits">
        <div className="w-full"><DepositContent /></div>
      </KYCGuard>
    </div>
  );
}