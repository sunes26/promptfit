// @vitest-environment node
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { candidateSchema } from "../../../scripts/news-pipeline/types";
import { createManualCollector, manualCollector } from "../../../scripts/news-pipeline/collectors/manual";
import { PERIOD_W49, fakeHttp, makeDeps } from "../../../scripts/news-pipeline/fixtures/test-helpers";

function dirWith(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "np-manual-"));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}
const deps = () => makeDeps(fakeHttp(() => ""));

describe("manualCollector", () => {
  it("폴더가 없으면 skipped 아님·빈 결과", async () => {
    const r = await createManualCollector(join(tmpdir(), "np-no-such-dir")).collect(PERIOD_W49, deps());
    expect(r).toEqual({ collector: "manual", candidates: [], warnings: [] });
  });

  it("폴더가 비어 있거나 .json이 아닌 파일만 있으면 빈 결과", async () => {
    const r = await createManualCollector(dirWith({ "example.json.sample": "[]", "README.txt": "x" })).collect(PERIOD_W49, deps());
    expect(r.candidates).toEqual([]);
    expect(r.skipped).toBeUndefined();
  });

  it("배열과 {items} 두 형식을 읽고 기본값(tier 1, 기간 밖 now면 기간 끝, kind manual)을 채운다", async () => {
    const dir = dirWith({
      "a.json": JSON.stringify([{ url: "https://x.test/a", title: "A 소식", summary: "<b>요약</b>" }]),
      "b.json": JSON.stringify({ items: [{ url: "https://x.test/b", title: "B", author: "홍길동", publishedAt: "2026-12-02T00:00:00Z", tier: 2, language: "en", note: "메모" }] }),
    });
    const r = await createManualCollector(dir).collect(PERIOD_W49, deps());
    expect(r.candidates).toHaveLength(2);
    expect(r.candidates[0]).toMatchObject({
      source: "manual", kind: "manual", tier: 1, summaryRaw: "요약", language: "ko",
      publishedAt: PERIOD_W49.end.toISOString(), author: null, metrics: {},
    });
    expect(r.candidates[1]).toMatchObject({ tier: 2, language: "en", author: "홍길동", publishedAt: "2026-12-02T00:00:00.000Z", summaryRaw: "메모" });
    r.candidates.forEach((c) => expect(candidateSchema.safeParse(c).success).toBe(true));
  });

  it("now가 기간 안이면 publishedAt 기본값은 now", async () => {
    const dir = dirWith({ "a.json": JSON.stringify([{ url: "https://x.test/a", title: "A" }]) });
    const inside = { ...deps(), now: () => new Date("2026-12-02T00:00:00Z") };
    const r = await createManualCollector(dir).collect(PERIOD_W49, inside);
    expect(r.candidates[0].publishedAt).toBe("2026-12-02T00:00:00.000Z");
  });

  it("깨진 JSON·스키마 위반·잘못된 URL은 건너뛰고 warnings", async () => {
    const dir = dirWith({
      "broken.json": "{not json",
      "mix.json": JSON.stringify([{ title: "no url" }, { url: "ftp://x.test/a", title: "ftp" }, { url: "https://x.test/ok", title: "ok" }]),
    });
    const r = await createManualCollector(dir).collect(PERIOD_W49, deps());
    expect(r.candidates.map((c) => c.title)).toEqual(["ok"]);
    expect(r.warnings).toHaveLength(3);
  });

  it("important·importantReason·imageUrl·imageSource를 후보에 실어 준다(없으면 키도 없다)", async () => {
    const dir = dirWith({
      "a.json": JSON.stringify([
        { url: "https://x.test/a", title: "A", important: true, importantReason: "정책 변화", imageUrl: "https://img.test/a.png", imageSource: "회사 보도자료 페이지" },
        { url: "https://x.test/b", title: "B" },
      ]),
    });
    const r = await createManualCollector(dir).collect(PERIOD_W49, deps());
    expect(r.candidates[0]).toMatchObject({ important: true, importantReason: "정책 변화", imageUrl: "https://img.test/a.png", imageSource: "회사 보도자료 페이지" });
    expect(Object.keys(r.candidates[1])).not.toEqual(expect.arrayContaining(["important", "imageUrl", "imageSource", "importantReason"]));
    r.candidates.forEach((c) => expect(candidateSchema.safeParse(c).success).toBe(true));
  });

  it("https가 아닌 imageUrl이나 타입이 틀린 important는 해당 항목만 건너뛰고 경고", async () => {
    const dir = dirWith({
      "a.json": JSON.stringify([
        { url: "https://x.test/a", title: "http 이미지", imageUrl: "http://img.test/a.png" },
        { url: "https://x.test/b", title: "문자 important", important: "yes" },
        { url: "https://x.test/c", title: "ok", important: false },
      ]),
    });
    const r = await createManualCollector(dir).collect(PERIOD_W49, deps());
    expect(r.candidates.map((c) => c.title)).toEqual(["ok"]);
    expect(r.warnings).toHaveLength(2);
    expect(r.warnings[0]).toMatch(/imageUrl/);
  });

  it("기본 manual 폴더(.sample만 존재)에서도 throw하지 않는다", async () => {
    const r = await manualCollector.collect(PERIOD_W49, deps());
    expect(r.collector).toBe("manual");
    expect(r.skipped).toBeUndefined();
  });
});
