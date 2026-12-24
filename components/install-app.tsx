"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BASE_PATH } from "@/lib/site";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

// 브라우저가 "설치할 수 있다"고 알려 줄 때 한 번만 오므로, 어느 화면에서 와도 기억해 둔다
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();
function remember(event: InstallEvent | null) {
  installEvent = event;
  listeners.forEach((listener) => listener());
}
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    remember(event as InstallEvent);
  });
  window.addEventListener("appinstalled", () => remember(null));
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const APP_MODE = "(display-mode: standalone)";
function subscribeMode(listener: () => void) {
  const query = matchMedia(APP_MODE);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

// 인터넷 없이도 열리게 하는 public/sw.js 를 등록한다
export function OfflineReady() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker?.register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` }).catch(() => {});
  }, []);
  return null;
}

export function InstallApp() {
  const event = useSyncExternalStore(subscribe, () => installEvent, () => null);
  const installed = useSyncExternalStore(subscribeMode, () => matchMedia(APP_MODE).matches, () => true);
  const [help, setHelp] = useState(false);
  if (installed) return null; // 이미 앱으로 열었다

  async function install() {
    if (!event) return setHelp(true);
    await event.prompt();
    remember(null); // 같은 알림은 두 번 쓸 수 없다
  }

  return (
    <section className="card">
      <h2>앱으로 설치하기</h2>
      <p>홈 화면에서 바로 열고, 인터넷이 끊겨도 기록을 볼 수 있습니다. AI 기능은 인터넷이 필요합니다.</p>
      <p><button type="button" onClick={install}>앱 설치</button></p>
      {help && (
        <div role="status">
          <p>이 브라우저에서는 메뉴에서 직접 설치해 주세요.</p>
          <p><b>아이폰</b> Safari에서 공유 버튼 → 홈 화면에 추가</p>
          <p><b>안드로이드</b> Chrome에서 메뉴(⋮) → 홈 화면에 추가</p>
          <p><b>컴퓨터</b> Chrome이나 Edge의 주소창 오른쪽 설치 아이콘</p>
          <p className="muted">카카오톡 같은 앱 안에서 열었다면 먼저 Safari나 Chrome으로 여세요.</p>
        </div>
      )}
      <p className="muted">아이폰은 설치한 앱의 기록이 Safari와 따로 저장됩니다. 먼저 설치한 뒤 기록을 시작하세요.</p>
    </section>
  );
}
