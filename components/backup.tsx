"use client";

import { useState } from "react";
import { makeBackup, parseBackup, type PhotoText } from "@/lib/backup";
import { InputError, type ActionResult } from "@/lib/form";
import { listPhotos, replacePhotos } from "@/lib/photos";
import { todayInKorea } from "@/lib/pregnancy";
import { update, type Data } from "@/lib/store";

const toUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});
const toBlob = (url: string) => {
  const [head, body] = url.split(",");
  return new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type: head.slice(5, head.indexOf(";")) });
};

async function download(data: Data): Promise<ActionResult> {
  const photos: PhotoText[] = [];
  for (const { blob, ...photo } of await listPhotos()) photos.push({ ...photo, url: await toUrl(blob) });
  const url = URL.createObjectURL(new Blob([makeBackup(data, photos)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `산모수첩-백업-${todayInKorea()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { ok: true, message: "백업 파일을 만들었습니다. 다운로드 폴더를 확인하고 안전한 곳에 보관하세요." };
}

async function restore(file: File, before: Data): Promise<ActionResult | null> {
  const { data, photos } = parseBackup(await file.text());
  const blobs = photos.map(({ url, ...photo }) => ({ ...photo, blob: toBlob(url) }));
  if (!confirm("지금 수첩의 기록과 사진이 모두 백업 파일의 내용으로 바뀝니다. 계속할까요?")) return null;
  const result = update(() => data, `기록과 사진 ${photos.length}장을 되살렸습니다.`);
  if (!result.ok) return result;
  try {
    await replacePhotos(blobs);
  } catch (error) {
    update(() => before, ""); // 사진을 못 담으면 기록도 되돌린다
    throw error;
  }
  return result;
}

export function Backup({ data }: { data: Data }) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<ActionResult | null>) {
    setBusy(true);
    setResult(null);
    try {
      setResult(await action());
    } catch (error) {
      const message = error instanceof InputError ? error.message : "처리하지 못했습니다. 저장 공간을 확인하고 다시 시도해 주세요.";
      setResult({ ok: false, message });
    }
    setBusy(false);
  }

  return (
    <section className="card">
      <h2>백업</h2>
      <p>휴대폰을 바꾸거나 브라우저를 정리하기 전에 기록과 사진을 파일로 저장해 두세요.</p>
      <p><button type="button" disabled={busy} onClick={() => run(() => download(data))}>백업 파일 저장</button></p>
      <label>
        백업 파일로 되살리기
        <input type="file" accept=".json,application/json" disabled={busy} onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          if (file) run(() => restore(file, data)).finally(() => { input.value = ""; });
        }} />
      </label>
      <p role="status" className={result?.ok ? "success" : "error"} hidden={!result}>{result?.message}</p>
      <p className="muted">백업 파일은 암호로 잠기지 않습니다. 건강 기록이 들어 있으니 다른 사람에게 보내지 마세요.</p>
    </section>
  );
}
