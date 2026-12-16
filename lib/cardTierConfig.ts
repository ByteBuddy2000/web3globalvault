export const CARD_TIER_CONFIG = {
  BASIC: { dailyLimit: 15000, monthlyLimit: 50000, balance: 1000, paymentFee: 5000 },
  SILVER: { dailyLimit: 30000, monthlyLimit: 100000, balance: 5000, paymentFee: 10000 },
  GOLD: { dailyLimit: 45000, monthlyLimit: 250000, balance: 10000, paymentFee: 15000 },
  PLATINUM: { dailyLimit: 60000, monthlyLimit: 500000, balance: 25000, paymentFee: 20000 },
} as const;

export type CardTier = keyof typeof CARD_TIER_CONFIG;
