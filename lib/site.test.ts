import assert from "node:assert/strict";
import { test } from "node:test";
import { publicUrl } from "./site.ts";

test("QR 주소: 배포한 주소를 먼저 쓰고, 휴대폰에서 못 여는 주소는 쓰지 않는다", () => {
  assert.equal(publicUrl("http://localhost:3000"), null);
  assert.equal(publicUrl("http://192.168.0.2:3000"), null);
  assert.equal(publicUrl("https://example.com"), "https://example.com");
  assert.equal(publicUrl("https://preview.example.com", undefined, "app.example.com"), "https://app.example.com");
  assert.equal(publicUrl("http://localhost:3000", "https://my.example.com/"), "https://my.example.com");
});
