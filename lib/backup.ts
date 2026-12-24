import { COLORS, DEFAULT_DECOR, isHex, MAX_STICKERS, PATTERNS, placeSticker, type Decor } from "./decor.ts";
import { InputError, isDate, isDateTime } from "./form.ts";
import type { Data } from "./store.ts";

// 백업 파일: 기록과 사진을 한 파일(JSON)에 담는다. 사진은 data: 주소로 바꿔 넣는다.
export type PhotoText = { id: string; type: string; takenAt: string; memo: string; url: string };
const APP = "sanmo-note";

export const makeBackup = (data: Data, photos: PhotoText[]) => JSON.stringify({ app: APP, version: 1, data, photos });

type Raw = Record<string, unknown>;
const bad = () => new InputError("산모수첩 백업 파일이 아니거나 파일이 손상되었습니다.");
const object = (value: unknown): Raw => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw bad();
  return value as Raw;
};
const list = (value: unknown): Raw[] => {
  if (!Array.isArray(value)) throw bad();
  return value.map(object);
};
const str = (value: unknown, max: number): string => {
  if (typeof value !== "string" || value.length > max) throw bad();
  return value;
};
const check = <T>(value: unknown, test: (value: unknown) => value is T): T => {
  if (!test(value)) throw bad();
  return value;
};
const num = (value: unknown): number | null => {
  if (value !== null && !(typeof value === "number" && Number.isFinite(value))) throw bad();
  return value as number | null;
};

function readDecor(raw: Raw): Decor {
  const color = raw.color;
  return {
    color: isHex(color) || COLORS.some((c) => c.id === color) ? (color as string) : DEFAULT_DECOR.color,
    pattern: PATTERNS.some((p) => p.id === raw.pattern) ? (raw.pattern as string) : "plain",
    size: raw.size === "large" ? "large" : "normal",
    title: str(raw.title, 100),
    message: str(raw.message, 300),
    photoId: raw.photoId === null ? null : str(raw.photoId, 100),
    stickers: list(raw.stickers).slice(0, MAX_STICKERS).map((s) => placeSticker(
      { id: str(s.id, 100), emoji: str(s.emoji, 16), x: 50, y: 50, size: 2 },
      { x: num(s.x) ?? 50, y: num(s.y) ?? 50, size: num(s.size) ?? 2 },
    )),
  };
}

// 고른 파일을 믿지 않고 아는 항목만 형식을 확인해 꺼낸다. 하나라도 이상하면 아무것도 바꾸지 않는다
export function parseBackup(text: string): { data: Data; photos: PhotoText[] } {
  let file: Raw;
  try {
    file = object(JSON.parse(text));
  } catch {
    throw bad();
  }
  if (file.app !== APP || file.version !== 1) throw bad();
  const raw = object(file.data);
  const profile = raw.profile === null ? null : object(raw.profile);
  return {
    data: {
      profile: profile && { dueDate: check(profile.dueDate, isDate), babyName: str(profile.babyName, 100) },
      checkups: list(raw.checkups).map((c) => ({
        id: str(c.id, 100), date: check(c.date, isDate), weightKg: num(c.weightKg),
        systolic: num(c.systolic), diastolic: num(c.diastolic), memo: str(c.memo, 5000),
      })),
      appointments: list(raw.appointments).map((a) => ({
        id: str(a.id, 100), title: str(a.title, 500), dateTime: check(a.dateTime, isDateTime), hospital: str(a.hospital, 500),
        ...(typeof a.phone === "string" && /^[\d-]{3,20}$/.test(a.phone) && { phone: a.phone }),
        ...((a.booking === "pending" || a.booking === "confirmed") && { booking: a.booking }),
      })),
      dreams: list(raw.dreams).map((d) => ({
        id: str(d.id, 100), story: str(d.story, 10000), symbol: str(d.symbol, 50), dreamer: str(d.dreamer, 100),
        date: d.date === "" ? "" : check(d.date, isDate),
      })),
      decor: readDecor(object(raw.decor)),
    },
    photos: list(file.photos).map((p) => {
      const url = str(p.url, 40_000_000);
      if (!/^data:image\/(png|jpeg|webp|gif|avif|heic|heif|bmp);base64,/.test(url)) throw bad();
      return { id: str(p.id, 100), type: str(p.type, 100), takenAt: check(p.takenAt, isDate), memo: str(p.memo, 5000), url };
    }),
  };
}
