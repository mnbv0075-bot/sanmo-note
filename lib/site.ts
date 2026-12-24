// GitHub Pages에서만 값이 있다. 예: "/sanmo-note", "https://sanmo-note.vercel.app"
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "";

// 휴대폰에서 열 수 있는 주소. 배포한 주소를 먼저 쓰고, 내 컴퓨터(localhost)처럼 밖에서 못 여는 주소면 null
export function publicUrl(origin: string, siteUrl?: string, vercelHost?: string): string | null {
  for (const url of [siteUrl, vercelHost && `https://${vercelHost}`, origin]) {
    if (url && URL.canParse(url) && new URL(url).protocol === "https:" && new URL(url).hostname !== "localhost") {
      return new URL(url).origin;
    }
  }
  return null;
}
