const NETWORK_ADDRESS_PATTERNS: Record<string, RegExp> = {
  bitcoin: /^(bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/,
  erc20: /^0x[a-fA-F0-9]{40}$/,
  ethereum: /^0x[a-fA-F0-9]{40}$/,
  bep20: /^0x[a-fA-F0-9]{40}$/,
  trc20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  solana: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
  xrp: /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/,
};

const COIN_NETWORKS: Record<string, Set<string>> = {
  BTC: new Set(["bitcoin"]),
  BCH: new Set(["bitcoin cash", "bitcoincash"]),
  ETH: new Set(["erc20", "ethereum"]),
  USDT: new Set(["erc20", "trc20", "bep20"]),
  USDC: new Set(["erc20", "trc20", "bep20", "solana"]),
  BNB: new Set(["bep20"]),
  SOL: new Set(["solana"]),
  XRP: new Set(["xrp"]),
};

export function isValidCryptoAddress(network: string, address: string, coin?: string) {
  const pattern = NETWORK_ADDRESS_PATTERNS[network.toLowerCase()];
  const allowedNetworks = coin ? COIN_NETWORKS[coin.toUpperCase()] : undefined;
  return Boolean(pattern && (!coin || allowedNetworks?.has(network.toLowerCase())) && pattern.test(address.trim()));
}