export interface AssetUsdQuote {
  symbol: string;
  priceUsd: number;
  quotedAt: Date;
}

export interface AssetUsdQuotes {
  quotes: Record<string, AssetUsdQuote>;
  unavailable: Record<string, string>;
}

const CRYPTO_IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  USDT: "tether",
  SOL: "solana",
  ADA: "cardano",
  XRP: "ripple",
  DOGE: "dogecoin",
  SHIB: "shiba-inu",
  SHIBA: "shiba-inu",
  AVAX: "avalanche-2",
};

const PRICE_CACHE_TTL_MS = 60_000;
const quoteCache = new Map<string, AssetUsdQuote>();

export async function getAssetUsdQuotes(rawSymbols: string[]): Promise<AssetUsdQuotes> {
  const symbols = [...new Set(rawSymbols.map((symbol) => symbol.trim().toUpperCase()).filter(Boolean))];
  const quotes: Record<string, AssetUsdQuote> = {};
  const unavailable: Record<string, string> = {};

  for (let index = 0; index < symbols.length; index += 4) {
    const batch = symbols.slice(index, index + 4);
    const results = await Promise.allSettled(batch.map((symbol) => getAssetUsdQuote(symbol)));
    results.forEach((result, batchIndex) => {
      const symbol = batch[batchIndex];
      if (result.status === "fulfilled") {
        quotes[symbol] = result.value;
      } else {
        unavailable[symbol] = "USD price is temporarily unavailable";
      }
    });
  }

  return { quotes, unavailable };
}

export async function getAssetUsdQuote(
  rawSymbol: string,
  options: { refresh?: boolean } = {}
): Promise<AssetUsdQuote> {
  const symbol = rawSymbol.trim().toUpperCase();
  if (!symbol) {
    throw new Error("Asset symbol is required for USD conversion");
  }
  if (symbol === "USD") {
    return { symbol, priceUsd: 1, quotedAt: new Date() };
  }

  const cached = quoteCache.get(symbol);
  if (!options.refresh && cached && Date.now() - cached.quotedAt.getTime() < PRICE_CACHE_TTL_MS) {
    return cached;
  }

  const cryptoId = CRYPTO_IDS[symbol];
  const apiKey = process.env.FINNHUB_KEY;
  if (!cryptoId && !apiKey) {
    throw new Error(`USD price feed is not configured for ${symbol}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const url = cryptoId
      ? `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(cryptoId)}&vs_currencies=usd`
      : `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(apiKey || "")}`;
    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(cryptoId && {
          "User-Agent": "Web3GlobalVault/1.0",
          ...(process.env.COINGECKO_API_KEY && {
            "x-cg-pro-api-key": process.env.COINGECKO_API_KEY,
          }),
        }),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Price provider returned HTTP ${response.status} for ${symbol}`);
    }

    const data = await response.json();
    const priceUsd = Number(cryptoId ? data[cryptoId]?.usd : data.c);
    if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
      throw new Error(`Price provider returned an invalid USD price for ${symbol}`);
    }

    const quote = { symbol, priceUsd, quotedAt: new Date() };
    quoteCache.set(symbol, quote);
    return quote;
  } finally {
    clearTimeout(timeout);
  }
}
