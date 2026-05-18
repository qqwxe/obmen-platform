import { config } from "./config.js";

export type RateSnapshot = {
  symbol: string;
  askPrice: number;
  bidPrice: number;
  close: number;
};

export async function fetchRapiraRate(symbol: string): Promise<RateSnapshot | null> {
  const response = await fetch(config.rapiraBaseUrl, {
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`Rapira responded with ${response.status}`);
  }

  const payload = (await response.json()) as {
    data?: Array<RateSnapshot>;
  };

  return payload.data?.find((item) => item.symbol === symbol) ?? null;
}
