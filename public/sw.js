// 인터넷이 끊겨도 앱이 열리도록 화면 파일을 기기에 담아 둔다. 수첩 기록과 AI 요청은 다루지 않는다.
const SCOPE = self.registration.scope; // Vercel은 "/", GitHub Pages는 "/sanmo-note/"
const PREFIX = `sanmo-note ${SCOPE} `;
const CACHE = `${PREFIX}v2`;
const PAGES = ["", "agent", "appointments", "checkups", "decorate", "dreams", "hospitals", "photos", "premium", "privacy", "profile", "qr", "report"];
const FILES = ["hospitals.json", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

// "/agent"와 "/agent/"를 같은 화면으로 본다
const pageKey = (url) => {
  const { origin, pathname } = new URL(url);
  return `${origin}${pathname.replace(/\/+$/, "")}/`;
};

// 주소가 옮겨진(redirect) 응답은 화면으로 쓸 수 없어 새 응답으로 바꿔 담는다
const savePage = async (cache, url, response) =>
  cache.put(pageKey(url), new Response(await response.blob(), { headers: { "Content-Type": "text/html; charset=utf-8" } }));

async function install() {
  const cache = await caches.open(CACHE);
  const assets = new Set(FILES.map((file) => SCOPE + file));
  await Promise.all(PAGES.map(async (page) => {
    const response = await fetch(SCOPE + page, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${page} ${response.status}`);
    const html = await response.clone().text();
    for (const [path] of html.matchAll(/\/[\w\-/]*_next\/static\/[\w\-./~%]+\.(?:js|css|woff2)/g)) {
      assets.add(new URL(path, SCOPE).href);
    }
    await savePage(cache, SCOPE + page, response);
  }));
  await cache.addAll([...assets]);
  await self.skipWaiting();
}

async function activate() {
  for (const name of await caches.keys()) {
    if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  }
  await self.clients.claim();
}

// 최신 화면을 먼저 받고, 안 되면 담아 둔 화면을 보여 준다
async function openPage(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await savePage(cache, request.url, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const saved = (await cache.match(pageKey(request.url))) ?? (await cache.match(SCOPE));
    if (saved) return saved;
    throw error;
  }
}

async function openFile(request, neverChanges) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request);
  if (saved && neverChanges) return saved;
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(SCOPE)) return;
  const path = request.url.slice(SCOPE.length).split("?")[0];
  if (request.mode === "navigate") {
    if (!path.startsWith("api/")) event.respondWith(openPage(request));
  } else if (path.startsWith("_next/static/")) event.respondWith(openFile(request, true));
  else if (FILES.includes(path)) event.respondWith(openFile(request, false));
});
