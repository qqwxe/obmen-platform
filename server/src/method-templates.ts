export type MethodTemplate = {
  code: string;
  titleRu: string;
  titleEn: string;
  type: "send" | "receive";
  icon: string;
  isCrypto?: boolean;
  network?: string;
};

export const methodTemplates: MethodTemplate[] = [
  { code: "bank-card", titleRu: "Банковская карта", titleEn: "Bank card", type: "send", icon: "card" },
  { code: "sbp", titleRu: "СБП", titleEn: "SBP", type: "send", icon: "zap" },
  { code: "cash-rub", titleRu: "Наличные RUB", titleEn: "Cash RUB", type: "send", icon: "cash" },
  { code: "cash-usd", titleRu: "Наличные USD", titleEn: "Cash USD", type: "send", icon: "cash" },
  { code: "cash-eur", titleRu: "Наличные EUR", titleEn: "Cash EUR", type: "send", icon: "cash" },
  { code: "btc", titleRu: "Bitcoin BTC", titleEn: "Bitcoin BTC", type: "send", icon: "btc", isCrypto: true, network: "BTC" },
  { code: "eth", titleRu: "Ethereum ETH", titleEn: "Ethereum ETH", type: "send", icon: "eth", isCrypto: true, network: "ETH" },
  { code: "sol", titleRu: "Solana SOL", titleEn: "Solana SOL", type: "send", icon: "sol", isCrypto: true, network: "SOL" },
  { code: "bnb", titleRu: "BNB BNB", titleEn: "BNB BNB", type: "send", icon: "bnb", isCrypto: true, network: "BNB" },
  { code: "ton", titleRu: "TON TON", titleEn: "TON TON", type: "send", icon: "ton", isCrypto: true, network: "TON" },
  { code: "xrp", titleRu: "XRP XRP", titleEn: "XRP XRP", type: "send", icon: "xrp", isCrypto: true, network: "XRP" },
  { code: "ltc", titleRu: "Litecoin LTC", titleEn: "Litecoin LTC", type: "send", icon: "ltc", isCrypto: true, network: "LTC" },
  { code: "usdt-erc20", titleRu: "Tether ERC20 USDT", titleEn: "Tether ERC20 USDT", type: "send", icon: "usdt", isCrypto: true, network: "USDT-ERC20" },
  { code: "usdt-trc20", titleRu: "Tether TRC20 USDT", titleEn: "Tether TRC20 USDT", type: "send", icon: "usdt", isCrypto: true, network: "USDT-TRC20" },
  { code: "usdc-erc20", titleRu: "USDCoin ERC20 USDC", titleEn: "USDCoin ERC20 USDC", type: "send", icon: "usdc", isCrypto: true, network: "USDC-ERC20" },
  { code: "cash-office", titleRu: "Наличные / офис", titleEn: "Cash / office", type: "receive", icon: "building" },
  { code: "cash-rub-receive", titleRu: "Наличные RUB", titleEn: "Cash RUB", type: "receive", icon: "cash" },
  { code: "cash-usd-receive", titleRu: "Наличные USD", titleEn: "Cash USD", type: "receive", icon: "cash" },
  { code: "cash-eur-receive", titleRu: "Наличные EUR", titleEn: "Cash EUR", type: "receive", icon: "cash" },
  { code: "btc-receive", titleRu: "Bitcoin BTC", titleEn: "Bitcoin BTC", type: "receive", icon: "btc", isCrypto: true, network: "BTC" },
  { code: "eth-receive", titleRu: "Ethereum ETH", titleEn: "Ethereum ETH", type: "receive", icon: "eth", isCrypto: true, network: "ETH" },
  { code: "sol-receive", titleRu: "Solana SOL", titleEn: "Solana SOL", type: "receive", icon: "sol", isCrypto: true, network: "SOL" },
  { code: "bnb-receive", titleRu: "BNB BNB", titleEn: "BNB BNB", type: "receive", icon: "bnb", isCrypto: true, network: "BNB" },
  { code: "ton-receive", titleRu: "TON TON", titleEn: "TON TON", type: "receive", icon: "ton", isCrypto: true, network: "TON" },
  { code: "xrp-receive", titleRu: "XRP XRP", titleEn: "XRP XRP", type: "receive", icon: "xrp", isCrypto: true, network: "XRP" },
  { code: "ltc-receive", titleRu: "Litecoin LTC", titleEn: "Litecoin LTC", type: "receive", icon: "ltc", isCrypto: true, network: "LTC" },
  { code: "usdt-erc20-receive", titleRu: "Tether ERC20 USDT", titleEn: "Tether ERC20 USDT", type: "receive", icon: "usdt", isCrypto: true, network: "USDT-ERC20" },
  { code: "usdt-trc20-receive", titleRu: "Tether TRC20 USDT", titleEn: "Tether TRC20 USDT", type: "receive", icon: "usdt", isCrypto: true, network: "USDT-TRC20" },
  { code: "usdc-erc20-receive", titleRu: "USDCoin ERC20 USDC", titleEn: "USDCoin ERC20 USDC", type: "receive", icon: "usdc", isCrypto: true, network: "USDC-ERC20" }
];
