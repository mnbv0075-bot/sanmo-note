// 서버에서만 쓴다. Google Play에 구매가 진짜인지 묻고, 진짜면 확인 처리한다(3일 안에 하지 않으면 자동 환불된다).
import { createSign } from "node:crypto";

export const PACKAGE_NAME = "io.github.mnbv0075_bot.sanmonote";
export const PRODUCT_ID = "premium";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";

export type Account = { client_email: string; private_key: string };
export type PurchaseState = "active" | "pending" | "invalid";

export function readAccount(json: string | undefined): Account | null {
  try {
    const account = JSON.parse(json ?? "");
    return typeof account.client_email === "string" && typeof account.private_key === "string" ? account : null;
  } catch {
    return null;
  }
}

async function accessToken(account: Account, send: typeof fetch, now: number): Promise<string> {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const iat = Math.floor(now / 1000);
  const body = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: TOKEN_URL, iat, exp: iat + 600,
  })}`;
  const assertion = `${body}.${createSign("RSA-SHA256").update(body).sign(account.private_key, "base64url")}`;
  const response = await send(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`token ${response.status}`);
  return (await response.json()).access_token;
}

export async function verifyPurchase(
  token: string, account: Account, send: typeof fetch = fetch, now = Date.now(),
): Promise<PurchaseState> {
  const headers = { Authorization: `Bearer ${await accessToken(account, send, now)}` };
  const url = `${API}/${PACKAGE_NAME}/purchases/products/${PRODUCT_ID}/tokens/${encodeURIComponent(token)}`;
  const response = await send(url, { headers, signal: AbortSignal.timeout(10_000) });
  if ([400, 404, 410].includes(response.status)) return "invalid"; // 없는 구매
  if (!response.ok) throw new Error(`purchase ${response.status}`);
  const purchase = await response.json();
  if (purchase.purchaseState === 2) return "pending"; // 편의점 결제처럼 아직 입금 전
  if (purchase.purchaseState !== 0) return "invalid"; // 취소 또는 환불
  if (purchase.acknowledgementState !== 1) {
    const done = await send(`${url}:acknowledge`, { method: "POST", headers, signal: AbortSignal.timeout(10_000) });
    if (!done.ok) throw new Error(`acknowledge ${done.status}`);
  }
  return "active";
}
