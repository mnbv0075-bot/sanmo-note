import type { MetadataRoute } from "next";

// 휴대폰 홈 화면에 추가했을 때의 이름, 아이콘, 색
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "산모수첩",
    short_name: "산모수첩",
    description: "임신 주차, 검진 기록, 일정과 사진을 한곳에 모아 두는 수첩",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#fbeef0",
    theme_color: "#fbeef0",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
