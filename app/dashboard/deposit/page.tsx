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
};

const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  bank: { bankName: "", accountName: "", accountNumber: "", routingNumber: "", instructions: "" },
  card: { paymentLink: "", instructions: "" },
  paypal: { email: "", link: "", instructions: "" },
  giftcard: { recipient: "", instructions: "" },
  cashapp: { tag: "", instructions: "" },
  cryptoAddresses: {
    BTC: { Bitcoin: "bc1q876w5vxqlpgzyyxzhxr24chalg5z74ztvp75dp" },
    ETH: { ERC20: "0xfE09a5D6Cd24f4E6172627011b85866DE3fBf447" },
    USDT: { ERC20: "0xfE09a5D6Cd24f4E6172627011b85866DE3fBf447", TRC20: "TRr2kB36MdKnXanodWFyp5D9zub1tLxpCm", BEP20: "0x8a3F1c2E6B47d9aA0c1e2D8f3B9e7Ad4C5f1E2B6" },
    BNB: { BEP20: "0xfE09a5D6Cd24f4E6172627011b85866DE3fBf447" },
    SOL: { Solana: "GtVu1NbCoowWyfknjrWe9ajL4BDF74MjkcitryVpa3bh" },
    XRP: { Xrp: "rp5PMThCE9FtANy7ULtN4X43fNf7oXW6mt" },
  },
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
  };
}

function getCardType(number: string) {
  const n = number.replace(/\s/g, "");
  if (/^4/.test(n)) return "Visa";
  if (/^5[1-5]/.test(n)) return "MasterCard";
  if (/^3[47]/.test(n)) return "American Express";
  if (/^6(?:011|5)/.test(n)) return "Discover";
  return "Unknown";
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
  const [bankError, setBankError] = useState("");

  const [cardAmount, setCardAmount] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCVV, setCardCVV] = useState("");
  const [cardError, setCardError] = useState("");

  const [paypalAmount, setPaypalAmount] = useState("");
  const [giftCardAmount, setGiftCardAmount] = useState("");
  const [giftCardCode, setGiftCardCode] = useState("");
  const [cashAppAmount, setCashAppAmount] = useState("");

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
        if (!selectedAddress) return;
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
    if (!cardAmount || Number(cardAmount) <= 0) {
      setCardError("Enter a valid amount.");
      return false;
    }
    if (!/^\d{16}$/.test(cardNumber.replace(/\s/g, ""))) {
      setCardError("Invalid card number.");
      return false;
    }
    if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
      setCardError("Expiry must be MM/YY.");
      return false;
    }
    if (!/^\d{3}$/.test(cardCVV)) {
      setCardError("CVV must be 3 digits.");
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
      setNotice(`Deposit submitted. Reference: ${data.transactionId}`);
      setBankAmount("");
      setCardAmount("");
      setPaypalAmount("");
      setGiftCardAmount("");
      setGiftCardCode("");
      setCashAppAmount("");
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
      await submitDeposit({ method: "bank", amount: bankAmount, bankName, accountNumber: bankAcct });
    }
  };

  const handleCardSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (validateCard()) {
      await submitDeposit({ method: "card", amount: cardAmount, cardNumber, cardExpiry, cardCVV });
    }
  };

  const handlePaypalSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!paypalAmount || Number(paypalAmount) <= 0) {
      setNotice("Enter a valid amount for PayPal deposit.");
      return;
    }
    await submitDeposit({ method: "paypal", amount: paypalAmount, paypalEmail: settings.paypal.email, paypalLink: settings.paypal.link });
  };

  const handleGiftCardSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!giftCardAmount || Number(giftCardAmount) <= 0 || !giftCardCode.trim()) {
      setNotice("Enter a valid amount and gift card code.");
      return;
    }
    await submitDeposit({ method: "giftcard", amount: giftCardAmount, giftCardCode });
  };

  const handleCashAppSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!cashAppAmount || Number(cashAppAmount) <= 0) {
      setNotice("Enter a valid amount for Cash App deposit.");
      return;
    }
    await submitDeposit({ method: "cashapp", amount: cashAppAmount, cashAppTag: settings.cashapp.tag });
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
    { method: "crypto", fullLabel: "Crypto", icon: <Bitcoin className="w-4 h-4 shrink-0" /> },
  ];

  return (
    <div className="min-h-screen w-full px-4 py-8 sm:p-6 max-w-4xl mx-auto flex flex-col justify-center">
      <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-10">
        <h2 className="text-2xl sm:text-3xl font-bold text-accent mb-2">Deposit Funds</h2>
        <p className="text-text-200 text-sm sm:text-base">Select your preferred method to deposit into your account.</p>
        {notice && <p className="mt-3 text-sm text-accent">{notice}</p>}
      </div>

      <div className="max-w-3xl mx-auto w-full grid grid-cols-2 gap-2 sm:flex sm:justify-center sm:gap-4 mb-6 sm:mb-8">
        {methodOptions.map(({ method, fullLabel, icon }) => (
          <button
            key={method}
            onClick={() => setDepositMethod(method)}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 py-2.5 sm:px-4 border rounded-lg shadow text-xs sm:text-sm transition-all duration-300 ${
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
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input type="number" value={bankAmount} onChange={(e) => setBankAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Bank Name</label><input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter bank name" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Account Number</label><input type="text" value={bankAcct} onChange={(e) => setBankAcct(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter account number" /></div>
              {bankError && <div className="text-danger-400 text-sm mb-2">{bankError}</div>}
              <button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Deposit"}</button>
            </form>
          </>
        )}

        {depositMethod === "card" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Card Payment</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-2">
              {settings.card.paymentLink && <div><span className="text-text-300">Payment link:</span> <a href={settings.card.paymentLink} target="_blank" rel="noreferrer" className="text-accent break-all">{settings.card.paymentLink}</a></div>}
              {settings.card.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.card.instructions}</div>}
            </div>
            <form className="space-y-5 sm:space-y-6" onSubmit={handleCardSubmit}>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input type="number" value={cardAmount} onChange={(e) => setCardAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div>
              <div><label className="block text-sm font-semibold text-text-100 mb-2">Card Number</label><input type="text" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="**** **** **** ****" />{cardNumber && <div className="text-xs text-accent mt-1">Card Type: {getCardType(cardNumber)}</div>}</div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4"><div><label className="block text-sm font-semibold text-text-100 mb-2">Expiry Date</label><input type="text" value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="MM/YY" /></div><div><label className="block text-sm font-semibold text-text-100 mb-2">CVV</label><input type="text" value={cardCVV} onChange={(e) => setCardCVV(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="123" /></div></div>
              {cardError && <div className="text-danger-400 text-sm mb-2">{cardError}</div>}
              <button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Deposit"}</button>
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
            <form className="space-y-5" onSubmit={handlePaypalSubmit}><div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input type="number" value={paypalAmount} onChange={(e) => setPaypalAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div><button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit PayPal Deposit"}</button></form>
          </>
        )}

        {depositMethod === "giftcard" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Gift Card Deposit</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-2">
              {settings.giftcard.recipient && <div><span className="text-text-300">Gift Card Recipient:</span> {settings.giftcard.recipient}</div>}
              {settings.giftcard.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.giftcard.instructions}</div>}
            </div>
            <form className="space-y-5" onSubmit={handleGiftCardSubmit}><div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input type="number" value={giftCardAmount} onChange={(e) => setGiftCardAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div><div><label className="block text-sm font-semibold text-text-100 mb-2">Gift Card Code</label><input type="text" value={giftCardCode} onChange={(e) => setGiftCardCode(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter gift card code or identifier" /></div><button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Gift Card Deposit"}</button></form>
          </>
        )}

        {depositMethod === "cashapp" && (
          <>
            <h3 className="text-lg sm:text-xl font-bold text-accent mb-5 sm:mb-6">Cash App Deposit</h3>
            <div className="mb-5 rounded-lg border border-white/10 bg-surface-300 p-4 text-sm space-y-2">
              {settings.cashapp.tag && <div><span className="text-text-300">Cash App Tag:</span> {settings.cashapp.tag}</div>}
              {settings.cashapp.instructions && <div className="text-amber-300 whitespace-pre-wrap">{settings.cashapp.instructions}</div>}
            </div>
            <form className="space-y-5" onSubmit={handleCashAppSubmit}><div><label className="block text-sm font-semibold text-text-100 mb-2">Amount (USD)</label><input type="number" value={cashAppAmount} onChange={(e) => setCashAppAmount(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Enter amount" /></div><button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Cash App Deposit"}</button></form>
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
            <form className="space-y-5" onSubmit={handleCryptoSubmit}><div><label className="block text-sm font-semibold text-text-100 mb-2">Amount ({crypto})</label><input type="number" value={cryptoAmount} onChange={(e) => setCryptoAmount(e.target.value)} min="0" step="any" className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder={`Amount of ${crypto} sent`} /></div><div><label className="block text-sm font-semibold text-text-100 mb-2">Blockchain Transaction Hash</label><input type="text" value={transactionHash} onChange={(e) => setTransactionHash(e.target.value)} className="w-full p-3 bg-surface-300 text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent text-sm sm:text-base" placeholder="Paste transaction hash" /></div>{cryptoError && <div className="text-danger-400 text-sm">{cryptoError}</div>}<button disabled={submitting} className="w-full btn-primary py-3 rounded-lg font-semibold text-base sm:text-lg shadow-md transition disabled:opacity-50">{submitting ? "Submitting..." : "Submit Crypto Deposit"}</button></form>
            <div className="text-center mt-6"><img src={qrCode ?? `/${crypto.toLowerCase()}-qr.png`} alt={`${crypto} QR Code`} className="mx-auto w-36 h-36 sm:w-44 sm:h-44 mb-4 rounded border border-white/10 shadow" /><p className="text-text-200 text-xs sm:text-sm px-2">Scan the QR code to deposit {crypto} directly via {network}.</p></div>
          </>
        )}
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