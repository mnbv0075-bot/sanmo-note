import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import { readAccount, verifyPurchase } from "./play-verify.ts";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const account = { client_email: "test@example.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) as string };

// Google 서버를 흉내 낸다
function google(status: number, purchase: object, acknowledge = 200) {
  const calls: string[] = [];
  const send = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    if (url.includes("oauth2")) return Response.json({ access_token: "t" });
    if (url.endsWith(":acknowledge")) return new Response(null, { status: acknowledge });
    return Response.json(purchase, { status });
  }) as typeof fetch;
  return { send, calls };
}

test("결제: 진짜 구매는 한 번만 확인 처리한다", async () => {
  const fresh = google(200, { purchaseState: 0, acknowledgementState: 0 });
  assert.equal(await verifyPurchase("a/b", account, fresh.send), "active");
  assert.ok(fresh.calls.at(-1)!.endsWith("/tokens/a%2Fb:acknowledge"));
  const known = google(200, { purchaseState: 0, acknowledgementState: 1 });
  assert.equal(await verifyPurchase("x", account, known.send), "active");
  assert.equal(known.calls.length, 2);
});

test("결제: 가짜, 환불, 입금 전 구매로는 기능을 열지 않는다", async () => {
  assert.equal(await verifyPurchase("x", account, google(404, {}).send), "invalid");
  assert.equal(await verifyPurchase("x", account, google(200, { purchaseState: 1 }).send), "invalid");
  assert.equal(await verifyPurchase("x", account, google(200, {}).send), "invalid");
  assert.equal(await verifyPurchase("x", account, google(200, { purchaseState: 2 }).send), "pending");
});

test("결제: Google 오류나 확인 처리 실패는 성공으로 보지 않는다", async () => {
  await assert.rejects(verifyPurchase("x", account, google(500, {}).send));
  await assert.rejects(verifyPurchase("x", account, google(200, { purchaseState: 0 }, 500).send));
  assert.equal(readAccount(undefined), null);
  assert.equal(readAccount("{}"), null);
});
