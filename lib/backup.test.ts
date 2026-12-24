import assert from "node:assert/strict";
import { test } from "node:test";
import { makeBackup, parseBackup } from "./backup.ts";
import { DEFAULT_DECOR } from "./decor.ts";
import type { Data } from "./store.ts";

const data: Data = {
  profile: { dueDate: "2027-04-15", babyName: "튼튼이" },
  checkups: [{ id: "c", date: "2026-11-26", weightKg: 60.2, systolic: 116, diastolic: 74, memo: "예시" }],
  appointments: [{ id: "a", title: "검진", dateTime: "2027-01-05T10:30", hospital: "병원", phone: "053-123-4567", booking: "pending" }],
  dreams: [{ id: "d", story: "잉어", symbol: "fish", dreamer: "할머니", date: "" }],
  decor: { ...DEFAULT_DECOR, color: "#123456", stickers: [{ id: "s", emoji: "🌸", x: 50, y: 50, size: 2 }] },
};
const photos = [{ id: "p", type: "초음파", takenAt: "2026-12-01", memo: "", url: "data:image/png;base64,AAAA" }];

test("백업: 저장한 파일로 기록과 사진이 그대로 돌아온다", () => {
  assert.deepEqual(parseBackup(makeBackup(data, photos)), { data, photos });
});

test("백업: 다른 파일이나 손상된 파일은 받지 않는다", () => {
  const broken = (change: (file: { app: string; data: Record<string, unknown>; photos: { url: string }[] }) => void) => {
    const file = JSON.parse(makeBackup(data, photos));
    change(file);
    return JSON.stringify(file);
  };
  for (const text of [
    "", "[]", "{}", "null",
    broken((f) => { f.app = "other"; }),
    broken((f) => { f.data.checkups = "x"; }),
    broken((f) => { f.data.profile = { dueDate: "내일", babyName: "" }; }),
    broken((f) => { f.data.checkups = [{ ...data.checkups[0], weightKg: "60" }]; }),
    broken((f) => { f.photos[0].url = "https://example.com/a.png"; }),
    broken((f) => { f.photos[0].url = "data:text/html;base64,AAAA"; }),
  ]) assert.throws(() => parseBackup(text), /백업 파일/);
});
