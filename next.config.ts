import type { NextConfig } from "next";

// GitHub Pages는 서버가 없어 화면만 정적 파일로 만들고, AI 요청은 Vercel 서버로 보낸다 (.github/workflows/pages.yml)
const basePath = process.env.NEXT_PUBLIC_BASE_PATH;

const nextConfig: NextConfig = {
  // 정적 파일로 만들 때는 아직 지원되지 않는다
  cacheComponents: !basePath,
  partialPrefetching: !basePath,
  ...(basePath
    ? { output: "export", basePath, trailingSlash: true }
    : {
        // GitHub Pages에서 연 화면도 AI 서버를 부를 수 있게 허용한다
        headers: async () => [{
          source: "/api/:path*",
          headers: [
            { key: "Access-Control-Allow-Origin", value: "https://mnbv0075-bot.github.io" },
            { key: "Access-Control-Allow-Methods", value: "POST, OPTIONS" },
            { key: "Access-Control-Allow-Headers", value: "Content-Type" },
          ],
        }],
      }),
};

export default nextConfig;
