// @vitest-environment node
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { main, parseCliArgs, readPreviousUrls } from "../../../scripts/news-pipeline/cli";
import { parseMediaArgs } from "../../../scripts/news-pipeline/media/cli";
import { HttpError } from "../../../scripts/news-pipeline/http";
import { fakeHttp } from "../../../scripts/news-pipeline/fixtures/test-helpers";
import { weeklyReportSchema } from "../../../scripts/news-pipeline/runner";
import type { Collector } from "../../../scripts/news-pipeline/types";
import { cand } from "./helpers";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "news-cli-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("parseCliArgs", () => {
  const now = new Date("2026-12-07T00:00:00Z");
  it("--top 기본 8(카테고리별 상한), --prev 경로", () => {
    expect(parseCliArgs([], now)).toMatchObject({ top: 8, prev: null });
    expect(parseCliArgs(["--top", "5", "--prev", "p.json"], now)).toMatchObject({ top: 5, prev: "p.json" });
  });
  it("--no-image-filter 없으면 이미지 필터 켜짐, 있으면 꺼짐", () => {
    expect(parseCliArgs([], now).imageFilter).toBe(true);
    expect(parseCliArgs(["--no-image-filter"], now).imageFilter).toBe(false);
  });
  it("잘못된 --top은 오류", () => {
    expect(() => parseCliArgs(["--top", "0"], now)).toThrow(/--top/);
  });
});

describe("parseMediaArgs", () => {
  it("--top 없으면 전부(null), 있으면 상한", () => {
    expect(parseMediaArgs([]).top).toBeNull();
    expect(parseMediaArgs(["--top", "3"]).top).toBe(3);
    expect(() => parseMediaArgs(["--top", "x"])).toThrow();
  });
});

describe("readPreviousUrls", () => {
  it("URL 문자열 배열만 허용한다", async () => {
    const good = path.join(dir, "g.json");
    await writeFile(good, JSON.stringify(["https://a.test/1"]), "utf8");
    await expect(readPreviousUrls(good)).resolves.toEqual(["https://a.test/1"]);
    const bad = path.join(dir, "b.json");
    await writeFile(bad, JSON.stringify({ urls: [] }), "utf8");
    await expect(readPreviousUrls(bad)).rejects.toThrow(/배열/);
  });
});

describe("main --dry-run", () => {
  it("픽스처로 전체 후보와 shortlist를 저장하고 수동 제출 0건 경고를 낸다", async () => {
    const code = await main(["--week", "2026-W49", "--dry-run", "--out", dir]);
    expect(code).toBe(0);
    const report = weeklyReportSchema.parse(JSON.parse(await readFile(path.join(dir, "2026-W49.dryrun.json"), "utf8")));
    expect(report.candidates.length).toBeGreaterThan(0);
    expect(report.shortlist.length).toBeLessThanOrEqual(report.candidates.length);
    // 수동 제출 경고는 manual/ 폴더 내용에 따라 달라지므로(실제 주차 제출 파일이 있을 수 있음) 건수와의 일관성만 확인한다.
    const hasManualWarning = /수동 제출/.test(report.warnings.join());
    expect(hasManualWarning).toBe(report.totals.manual === 0);
  });

  it("dry-run은 네트워크 없이 이미지 탐지를 건너뛰고(found+dry-run-skipped) 필터로 제외하지 않는다", async () => {
    expect(await main(["--week", "2026-W49", "--dry-run", "--out", dir])).toBe(0);
    const report = weeklyReportSchema.parse(JSON.parse(await readFile(path.join(dir, "2026-W49.dryrun.json"), "utf8")));
    expect(report.imageFilter).toBe("dry-run");
    expect(report.excludedForImage).toEqual([]);
    expect(report.shortlist.length).toBeGreaterThan(0);
    expect(report.shortlist.every((r) => r.imageProbe?.status === "found")).toBe(true);
    expect(report.shortlist.some((r) => r.imageProbe?.reason === "dry-run-skipped")).toBe(true);
  });

  it("--no-image-filter는 필터를 끈다(imageFilter off, imageProbe 없음)", async () => {
    expect(await main(["--week", "2026-W49", "--dry-run", "--no-image-filter", "--out", dir])).toBe(0);
    const report = weeklyReportSchema.parse(JSON.parse(await readFile(path.join(dir, "2026-W49.dryrun.json"), "utf8")));
    expect(report.imageFilter).toBe("off");
    expect(report.shortlist.every((r) => r.imageProbe === undefined)).toBe(true);
  });

  it("알 수 없는 옵션은 종료코드 2", async () => {
    expect(await main(["--no-such-flag"])).toBe(2);
  });
});

describe("main live 이미지 검토 시트(주입 http·수집기, 네트워크 없음)", () => {
  const page = (url: string): string => {
    if (url.endsWith("/robots.txt")) throw new HttpError("HTTP 404", 404, url);
    if (url.endsWith("/muse")) return '<meta property="og:image" content="https://cdn.test/header.mp4">';
    return '<meta property="og:image" content="https://cdn.test/hero.png">';
  };
  const collector: Collector = {
    name: "stub",
    collect: async () => ({
      collector: "stub",
      warnings: [],
      candidates: [
        cand({ kind: "manual", url: "https://news.test/a", title: "이미지 있는 소식" }),
        cand({ kind: "manual", url: "https://news.test/muse", title: "영상만 있는 소식" }),
      ],
    }),
  };

  it("live + 이미지 필터 on이면 <week>.image-review.html을 보고서 옆에 저장한다", async () => {
    const http = fakeHttp(page);
    const code = await main(["--week", "2026-W49", "--out", dir], { http, collectors: [collector] });
    expect(code).toBe(0);
    const report = weeklyReportSchema.parse(JSON.parse(await readFile(path.join(dir, "2026-W49.json"), "utf8")));
    expect(report.imageFilter).toBe("on");
    const html = await readFile(path.join(dir, "2026-W49.image-review.html"), "utf8");
    expect(html).toContain("https://cdn.test/hero.png");
    expect(html).toContain("https://cdn.test/header.mp4");
    expect(html).toContain("영상만 있는 소식");
    expect(http.requests.every((r) => r.url.startsWith("https://news.test/"))).toBe(true);
  });

  it("--no-image-filter이면 시트를 만들지 않는다", async () => {
    const http = fakeHttp(() => {
      throw new Error("호출되면 안 됨");
    });
    expect(await main(["--week", "2026-W49", "--no-image-filter", "--out", dir], { http, collectors: [collector] })).toBe(0);
    expect(existsSync(path.join(dir, "2026-W49.json"))).toBe(true);
    expect(existsSync(path.join(dir, "2026-W49.image-review.html"))).toBe(false);
  });

  it("--dry-run이면 시트를 만들지 않는다", async () => {
    expect(await main(["--week", "2026-W49", "--dry-run", "--out", dir])).toBe(0);
    expect(existsSync(path.join(dir, "2026-W49.dryrun.json"))).toBe(true);
    expect(existsSync(path.join(dir, "2026-W49.image-review.html"))).toBe(false);
  });
});
