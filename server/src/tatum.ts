import { config } from "./config.js";
import { prisma } from "./db.js";

const TATUM_API_BASE = "https://api.tatum.io";
const USDT_TRC20_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

type TatumSubscriptionResponse = {
  id?: string | number;
  subscriptionId?: string | number;
};

type SupportedNetwork =
  | "BTC"
  | "ETH"
  | "LTC"
  | "USDT-TRC20"
  | "BNB"
  | "USDT-BEP20"
  | "SOL"
  | "XRP";

type TatumNetworkConfig = {
  chain: string;
  asset: string;
  contractAddress?: string;
};

const networkMap: Record<SupportedNetwork, TatumNetworkConfig> = {
  BTC: { chain: "bitcoin-mainnet", asset: "BTC" },
  ETH: { chain: "ethereum-mainnet", asset: "ETH" },
  LTC: { chain: "litecoin-mainnet", asset: "LTC" },
  "USDT-TRC20": { chain: "tron-mainnet", asset: "USDT", contractAddress: USDT_TRC20_CONTRACT },
  BNB: { chain: "bsc-mainnet", asset: "BNB" },
  "USDT-BEP20": { chain: "bsc-mainnet", asset: "USDT" },
  SOL: { chain: "solana-mainnet", asset: "SOL" },
  XRP: { chain: "xrp-mainnet", asset: "XRP" }
};

export function normalizeNetwork(network?: string | null): SupportedNetwork | null {
  if (!network) {
    return null;
  }

  const normalized = network.toUpperCase().replace(/[\s_]+/g, "-");
  if (normalized === "TRC20-USDT" || normalized === "USDT-TRON") {
    return "USDT-TRC20";
  }
  if (normalized === "BEP20-USDT" || normalized === "USDT-BSC") {
    return "USDT-BEP20";
  }
  return normalized in networkMap ? (normalized as SupportedNetwork) : null;
}

function getWebhookUrl() {
  if (!config.webhookBaseUrl) {
    return null;
  }
  return `${config.webhookBaseUrl.replace(/\/+$/, "")}/api/webhooks/tatum`;
}

async function tatumRequest<T>(path: string, options: RequestInit = {}) {
  if (!config.tatumApiKey) {
    throw new Error("TATUM_API_KEY is not configured");
  }

  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  headers.set("x-api-key", config.tatumApiKey);

  const response = await fetch(`${TATUM_API_BASE}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Tatum request failed: ${response.status}${text ? ` ${text}` : ""}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function isTatumEnabled() {
  return Boolean(config.tatumApiKey);
}

export function getTatumNetworkConfig(network?: string | null) {
  const normalized = normalizeNetwork(network);
  return normalized ? networkMap[normalized] : null;
}

export async function ensureTatumAddressSubscription(network?: string | null, address?: string | null) {
  const normalized = normalizeNetwork(network);
  const cleanAddress = address?.trim();
  const webhookUrl = getWebhookUrl();

  if (!normalized || !cleanAddress || !isTatumEnabled() || !webhookUrl) {
    if (!normalized || !cleanAddress) {
      console.log("[tatum] subscription skipped: missing normalized network or address");
    } else if (!isTatumEnabled()) {
      console.log("[tatum] subscription skipped: TATUM_API_KEY is not configured");
    } else {
      console.log("[tatum] subscription skipped: WEBHOOK_BASE_URL is not configured");
    }
    return null;
  }

  const existing = await prisma.addressSubscription.findUnique({
    where: {
      provider_network_address: {
        provider: "tatum",
        network: normalized,
        address: cleanAddress
      }
    }
  });

  if (existing?.subscriptionId) {
    return existing;
  }

  const networkConfig = networkMap[normalized];
  console.log(`[tatum] creating address subscription network=${normalized} address=${cleanAddress}`);

  const payload = {
    type: "ADDRESS_EVENT",
    attr: {
      chain: networkConfig.chain,
      address: cleanAddress,
      url: webhookUrl
    }
  };

  const created = await tatumRequest<TatumSubscriptionResponse>("/v4/subscription", {
    method: "POST",
    body: JSON.stringify(payload)
  });

  const subscriptionId = String(created.subscriptionId ?? created.id ?? "");
  if (!subscriptionId) {
    throw new Error("Tatum subscription created without id");
  }

  return prisma.addressSubscription.upsert({
    where: {
      provider_network_address: {
        provider: "tatum",
        network: normalized,
        address: cleanAddress
      }
    },
    update: { subscriptionId },
    create: {
      provider: "tatum",
      network: normalized,
      address: cleanAddress,
      subscriptionId
    }
  });
}

type WebhookMatchInput = {
  paymentAddress?: string | null;
  paymentNetwork?: string | null;
  sourceAmount: number;
  createdAt: Date;
};

function parseEventAmount(payload: Record<string, unknown>) {
  const candidates = [
    payload.amount,
    payload.value,
    payload.quantity,
    payload.tokenAmount,
    (payload.data as Record<string, unknown> | undefined)?.amount,
    (payload.data as Record<string, unknown> | undefined)?.value
  ];

  for (const candidate of candidates) {
    if (candidate == null) {
      continue;
    }
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function parseEventTimestamp(payload: Record<string, unknown>) {
  const candidates = [
    payload.blockTimestamp,
    payload.timestamp,
    payload.createdAt,
    (payload.data as Record<string, unknown> | undefined)?.blockTimestamp,
    (payload.data as Record<string, unknown> | undefined)?.timestamp
  ];

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }
    const date = new Date(String(candidate));
    if (!Number.isNaN(date.getTime())) {
      return date;
    }
    const millis = Number(candidate);
    if (Number.isFinite(millis) && millis > 0) {
      return new Date(millis);
    }
  }

  return new Date();
}

function parseEventAddress(payload: Record<string, unknown>) {
  const data = payload.data as Record<string, unknown> | undefined;
  const candidates = [
    payload.address,
    payload.counterAddress,
    payload.recipient,
    data?.address,
    data?.counterAddress,
    data?.recipient
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return null;
}

function parseEventTxId(payload: Record<string, unknown>) {
  const data = payload.data as Record<string, unknown> | undefined;
  const candidates = [
    payload.txId,
    payload.transactionHash,
    payload.hash,
    data?.txId,
    data?.transactionHash,
    data?.hash
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return null;
}

function matchesAsset(network: SupportedNetwork, payload: Record<string, unknown>) {
  const config = networkMap[network];
  const data = payload.data as Record<string, unknown> | undefined;
  const contractAddress = String(payload.contractAddress ?? data?.contractAddress ?? "").trim();
  const asset = String(payload.asset ?? payload.currency ?? data?.asset ?? data?.currency ?? "").toUpperCase();
  const token = String(payload.token ?? data?.token ?? "").toUpperCase();

  if (config.contractAddress) {
    return contractAddress.toUpperCase() === config.contractAddress.toUpperCase() || asset === config.asset || token === config.asset;
  }

  return asset === config.asset || token === config.asset || (!asset && !token);
}

export function parseTatumWebhookPayment(
  payload: Record<string, unknown>,
  order: WebhookMatchInput
): { txId: string; detectedAt: Date } | null {
  const normalized = normalizeNetwork(order.paymentNetwork);
  const address = parseEventAddress(payload);
  const txId = parseEventTxId(payload);
  const amount = parseEventAmount(payload);
  const detectedAt = parseEventTimestamp(payload);

  if (!normalized || !address || !txId || amount == null || !order.paymentAddress) {
    return null;
  }

  if (address !== order.paymentAddress.trim()) {
    return null;
  }

  if (!matchesAsset(normalized, payload)) {
    return null;
  }

  if (detectedAt < order.createdAt) {
    return null;
  }

  if (amount + 1e-8 < order.sourceAmount) {
    return null;
  }

  return { txId, detectedAt };
}
