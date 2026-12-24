"use client";

import { Loading } from "@/components/loading";
import { QrCode } from "@/components/qr-code";
import { BASE_PATH, publicUrl } from "@/lib/site";
import { useData } from "@/lib/store";

export default function QrPage() {
  const data = useData();
  if (!data) return <Loading />;
  const site = publicUrl(
    location.origin, process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
  );
  const url = site && site + BASE_PATH;

  return (
    <>
      <h1>휴대폰으로 열기</h1>
      <section className="card qr-card">
        {url ? (
          <>
            <QrCode url={url} />
            <p><b>휴대폰 카메라로 QR을 비춰 주세요</b></p>
            <p><a href={url}>{url.replace("https://", "")}</a></p>
          </>
        ) : (
          <p>지금 주소는 이 컴퓨터에서만 열립니다. 인터넷에 배포한 주소로 접속하면 여기에 QR이 나옵니다.</p>
        )}
      </section>
      <section className="card">
        <h2>앱처럼 쓰기</h2>
        <p><b>아이폰</b> Safari에서 공유 버튼 → 홈 화면에 추가</p>
        <p><b>안드로이드</b> Chrome에서 메뉴(⋮) → 홈 화면에 추가</p>
        <p className="muted">
          기록은 기기마다 따로 저장됩니다. QR로 연 휴대폰에서는 빈 수첩으로 시작하고, 이 기기의 기록은 보이지 않습니다.
        </p>
      </section>
    </>
  );
}
