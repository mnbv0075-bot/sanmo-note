import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("오프라인: 모든 화면과 파일이 sw.js 목록에 있다", () => {
  const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  const list = (name: string): string[] => JSON.parse(sw.match(new RegExp(`const ${name} = (\\[.*\\]);`))![1]);
  const root = new URL("../app/(notebook)/", import.meta.url);
  const pages = readdirSync(root).filter((name) => existsSync(new URL(`${name}/page.tsx`, root)));
  assert.deepEqual(list("PAGES").sort(), ["", ...pages].sort());
  for (const file of list("FILES")) {
    assert.ok(["public", "app"].some((dir) => existsSync(new URL(`../${dir}/${file}`, import.meta.url))), file);
  }
});
