"use client";

import { useSyncExternalStore } from "react";
import { API_ORIGIN } from "./site.ts";

// 프리미엄: 한 번 결제. 안드로이드 앱에서는 Google Play로 결제하고, 발표용 주소(GitHub Pages)에서는 체험용 결제창만 쓴다.
export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_PAY === "1";
export const DEMO_PRICE = "3,900원";
const PRODUCT_ID = "premium";
const PLAY = "https://play.google.com/billing";
const KEY = "sanmo-premium";

type Item = { itemId: string; title: string; price: { currency: string; value: string } };
type Purchase = { itemId: string; purchaseToken: string };
type Service = { getDetails(ids: string[]): Promise<Item[]>; listPurchases(): Promise<Purchase[]> };
type Result = { ok: boolean; message: string };

const listeners = new Set<() => void>();
function read(): boolean {
  try {
    return localStorage.getItem(KEY) === (IS_DEMO ? "demo" : "play");
  } catch {
    return false;
  }
}
function save(owned: boolean) {
  if (owned) localStorage.setItem(KEY, IS_DEMO ? "demo" : "play");
  else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
export const usePremium = () => useSyncExternalStore(subscribe, read, () => false);
export const setDemo = (owned: boolean) => { if (IS_DEMO) save(owned); };

// Google Play에서 설치한 앱에서만 값이 있다
async function playService(): Promise<Service | null> {
  const open = (window as unknown as { getDigitalGoodsService?: (url: string) => Promise<Service> }).getDigitalGoodsService;
  if (IS_DEMO || !open) return null;
  return open.call(window, PLAY).catch(() => null);
}

async function ask(body: object) {
  const response = await fetch(`${API_ORIGIN}/api/purchase`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data;
}

// 살 수 있으면 Google Play에 등록한 가격, 아니면 null
export async function playPrice(): Promise<string | null> {
  const service = await playService();
  if (!service) return null;
  const [[item], { ready }] = await Promise.all([service.getDetails([PRODUCT_ID]), ask({ check: true })]);
  if (!item || !ready) return null;
  return new Intl.NumberFormat("ko-KR", { style: "currency", currency: item.price.currency }).format(Number(item.price.value));
}

async function unlock(token: string): Promise<Result> {
  const { state } = await ask({ token });
  if (state === "active") {
    save(true);
    return { ok: true, message: "프리미엄이 열렸습니다. 고맙습니다!" };
  }
  if (state === "pending") return { ok: false, message: "입금을 기다리고 있습니다. 결제가 끝나면 구매 복원을 눌러 주세요." };
  return { ok: false, message: "확인되지 않는 구매입니다. Google Play의 주문 내역을 확인해 주세요." };
}

export async function buy(): Promise<Result> {
  let paid = false;
  try {
    const request = new PaymentRequest(
      [{ supportedMethods: PLAY, data: { sku: PRODUCT_ID } }],
      // 실제 금액은 Google Play에 등록한 가격으로 표시된다
      { total: { label: "프리미엄", amount: { currency: "KRW", value: "0" } } },
    );
    const response = await request.show();
    paid = true;
    const result = await unlock(response.details.purchaseToken).catch((error) => {
      response.complete("fail").catch(() => {});
      throw error;
    });
    await response.complete(result.ok ? "success" : "unknown").catch(() => {});
    return result;
  } catch (error) {
    if (paid) return { ok: false, message: "결제는 됐지만 확인하지 못했습니다. 다시 결제하지 말고 구매 복원을 눌러 주세요." };
    if ((error as Error).name === "AbortError") return { ok: false, message: "결제를 취소했습니다." };
    return { ok: false, message: "결제창을 열지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

// 휴대폰을 바꿨거나 확인이 끊겼을 때 되살리고, 환불했으면 닫는다
export async function restore(): Promise<Result> {
  const service = await playService();
  if (!service) return { ok: false, message: "Google Play에서 설치한 앱에서 눌러 주세요." };
  try {
    const purchase = (await service.listPurchases()).find((p) => p.itemId === PRODUCT_ID);
    if (purchase) return await unlock(purchase.purchaseToken);
    save(false);
    return { ok: false, message: "이 Google 계정으로 구매한 내역이 없습니다." };
  } catch {
    return { ok: false, message: "구매를 확인하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요." };
  }
}
