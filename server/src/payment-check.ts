type PaymentCheckResult = {
  paid: boolean;
  txId?: string;
  detectedAt?: Date;
  reason?: string;
};

const USDT_TRC20_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";

async function fetchJson(url: string) {
  console.log(`[payment-check] request -> ${url}`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

async function checkBlockcypher(chain: "btc" | "eth" | "ltc", address: string, amount: number, since: Date): Promise<PaymentCheckResult> {
  console.log(`[payment-check] BlockCypher check start chain=${chain} address=${address} amount=${amount}`);
  const data = await fetchJson(`https://api.blockcypher.com/v1/${chain}/main/addrs/${address}?limit=50`);
  const txrefs = [...(data.txrefs ?? []), ...(data.unconfirmed_txrefs ?? [])];
  const multiplier = chain === "eth" ? 1e18 : 1e8;
  const required = Math.round(amount * multiplier);
  const candidates = txrefs
    .map((tx: any) => ({
      txId: tx.tx_hash as string | undefined,
      value: Number(tx.value ?? 0),
      timestamp: tx.confirmed ? new Date(tx.confirmed) : new Date()
    }))
    .filter((tx: { txId?: string; value: number; timestamp: Date }) => tx.txId && tx.timestamp >= since && tx.value >= required)
    .sort((a: { timestamp: Date }, b: { timestamp: Date }) => a.timestamp.getTime() - b.timestamp.getTime());

  if (candidates[0]) {
    console.log(`[payment-check] BlockCypher payment found chain=${chain} tx=${candidates[0].txId}`);
    return { paid: true, txId: candidates[0].txId, detectedAt: candidates[0].timestamp };
  }

  console.log(`[payment-check] BlockCypher payment not found chain=${chain} address=${address}`);
  return { paid: false };
}

async function checkUsdtTrc20(address: string, amount: number, since: Date): Promise<PaymentCheckResult> {
  console.log(`[payment-check] TRC20 check start address=${address} amount=${amount}`);
  const data = await fetchJson(
    `https://api.trongrid.io/v1/accounts/${address}/transactions/trc20?limit=50&only_to=true&contract_address=${USDT_TRC20_CONTRACT}&min_timestamp=${since.getTime()}`
  );
  const transfers = data.data ?? [];
  const required = Math.round(amount * 1e6);
  const candidates = transfers
    .map((transfer: any) => ({
      txId: (transfer.transaction_id ?? transfer.txid) as string | undefined,
      value: Number(transfer.value ?? transfer.quant ?? transfer.amount ?? 0),
      timestamp: new Date(transfer.block_timestamp || transfer.block_ts || transfer.timestamp || 0)
    }))
    .filter((transfer: { txId?: string; value: number; timestamp: Date }) => transfer.txId && transfer.timestamp >= since && transfer.value >= required)
    .sort((a: { timestamp: Date }, b: { timestamp: Date }) => a.timestamp.getTime() - b.timestamp.getTime());

  if (candidates[0]) {
    console.log(`[payment-check] TRC20 payment found tx=${candidates[0].txId}`);
    return { paid: true, txId: candidates[0].txId, detectedAt: candidates[0].timestamp };
  }

  console.log(`[payment-check] TRC20 payment not found address=${address}`);
  return { paid: false };
}

export async function checkPaymentStatus(network: string, address: string, amount: number, createdAt: Date): Promise<PaymentCheckResult> {
  const normalized = network.toUpperCase().replace(/[\s_]+/g, "-");
  console.log(`[payment-check] normalized network=${normalized} address=${address} amount=${amount}`);

  if (normalized === "BTC") {
    return checkBlockcypher("btc", address, amount, createdAt);
  }
  if (normalized === "ETH") {
    return checkBlockcypher("eth", address, amount, createdAt);
  }
  if (normalized === "LTC") {
    return checkBlockcypher("ltc", address, amount, createdAt);
  }
  if (normalized === "USDT-TRC20") {
    return checkUsdtTrc20(address, amount, createdAt);
  }

  console.log(`[payment-check] unsupported network=${normalized}`);
  return { paid: false, reason: "unsupported-network" };
}
