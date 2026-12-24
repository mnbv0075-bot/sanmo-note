"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buy, DEMO_PRICE, IS_DEMO, playPrice, restore, setDemo, usePremium } from "@/lib/premium";

type Result = { ok: boolean; message: string };

export default function PremiumPage() {
  const premium = usePremium();
  const [price, setPrice] = useState<string | null>(IS_DEMO ? DEMO_PRICE : null);
  const [checked, setChecked] = useState(IS_DEMO);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!IS_DEMO) playPrice().then(setPrice, () => {}).finally(() => setChecked(true));
  }, []);

  async function run(action: () => Promise<Result>) {
    setBusy(true);
    setResult(null);
    setResult(await action());
    setBusy(false);
  }
  function payDemo() {
    setDemo(true);
    dialog.current?.close();
    setResult({ ok: true, message: "체험 결제를 마쳤습니다. 실제 돈은 나가지 않았습니다." });
  }

  return (
    <>
      <h1>프리미엄</h1>
      <section className="card">
        <h2>{premium ? "프리미엄을 쓰고 있습니다" : "한 번 결제로 계속 쓰기"}</h2>
        <ul>
          <li><b>기록 PDF</b> 검진, 일정, 태몽을 한 문서로 저장하거나 인쇄</li>
          <li><b>프리미엄 색 4가지</b> 노을, 바다, 포도, 밤하늘</li>
          <li><b>프리미엄 스티커 12개</b></li>
        </ul>
        {premium ? (
          <div className="choices">
            <Link href="/report" className="choice">기록 PDF 만들기</Link>
            <Link href="/decorate" className="choice">수첩 꾸미기</Link>
          </div>
        ) : price ? (
          <>
            <p className="price">{price} <span className="muted">{IS_DEMO ? "예시 가격" : "한 번만 결제"}</span></p>
            <p><button type="button" disabled={busy} onClick={() => (IS_DEMO ? dialog.current?.showModal() : run(buy))}>
              {busy ? "처리 중…" : IS_DEMO ? "체험 결제하기" : "구매하기"}
            </button></p>
          </>
        ) : (
          <p>{checked ? "Google Play에서 설치한 안드로이드 앱에서 구매할 수 있습니다. 지금은 판매 준비 중입니다." : "가격을 확인하고 있습니다…"}</p>
        )}
        <p role="status" className={result?.ok ? "success" : "error"} hidden={!result}>{result?.message}</p>
        {IS_DEMO
          ? premium && <button type="button" className="text" onClick={() => { setDemo(false); setResult(null); }}>체험 결제 취소하기</button>
          : <button type="button" className="text" disabled={busy} onClick={() => run(restore)}>구매 복원</button>}
      </section>
      <p className="muted">
        검진 기록, 병원 찾기, 급한 증상 안내, 백업은 결제하지 않아도 모두 쓸 수 있습니다. <Link href="/privacy">개인정보처리방침</Link>
      </p>

      {IS_DEMO && (
        <dialog ref={dialog} className="pay" aria-labelledby="pay-title">
          <p className="pay-demo">체험용 결제창 · 실제 돈이 나가지 않습니다</p>
          <h2 id="pay-title">산모수첩 프리미엄</h2>
          <dl>
            <div><dt>상품</dt><dd>프리미엄 (한 번 결제)</dd></div>
            <div><dt>결제 금액</dt><dd><b>{DEMO_PRICE}</b> (예시)</dd></div>
          </dl>
          <p className="muted">발표를 위한 화면입니다. 카드 번호 같은 결제 정보는 받지 않습니다. 실제 앱에서는 Google Play 결제창이 열립니다.</p>
          <div className="choices">
            <button type="button" onClick={payDemo}>체험 결제 완료</button>
            <button type="button" className="choice" onClick={() => dialog.current?.close()}>취소</button>
          </div>
        </dialog>
      )}
    </>
  );
}
