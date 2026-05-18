import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), "../.env") });
dotenv.config({ path: path.resolve(process.cwd(), ".env"), override: true });

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "change-me",
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",
  rapiraBaseUrl: process.env.RAPIRA_BASE_URL ?? "https://api.rapira.net/open/market/rates",
  tatumApiKey: process.env.TATUM_API_KEY ?? "",
  webhookBaseUrl: process.env.WEBHOOK_BASE_URL ?? ""
};
