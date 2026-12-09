// @vitest-environment node
import { describe, expect, it } from "vitest";
import { printSummary } from "../../../scripts/news-pipeline/logger";
import { buildReportWithImages, runCollectors } from "../../../scripts/news-pipeline/runner";
import type { ImageProbe } from "../../../scripts/news-pipeline/media/probe-rules";
import type { Collector, CollectorDeps } from "../../../scripts/news-pipeline/types";
import { cand, MID, PERIOD } from "./helpers";

const none: ImageProbe = { status: "none", urls: [], reason: "후보 없음" };
const deps: CollectorDeps = {
  http: { getText: async () => "", getJson: async () => ({}) },
  env: {},
  now: () => new Date(MID),
  log: { info: () => undefined, warn: () => undefined, error: () => undefined },
};

async function summary(mode: "live" | undefined): Promise<string> {
  const plain = cand({ kind: "manual", url: "https://e.com/p", title: "일반 수동" });
  const vip = cand({ kind: "manual", url: "https://e.com/v", title: "중요 수동", important: true });
  const collector: Collector = { name: "s", collect: async () => ({ collector: "s", candidates: [plain, vip], warnings: [] }) };
  const output = await runCollectors([collector], PERIOD, deps);
  const report = await buildReportWithImages({
    period: PERIOD, output, now: new Date(MID),
    ...(mode ? { imageProbe: { mode, run: async () => new Map([[plain.url, none], [vip.url, none]]) } } : {}),
  });
  let out = "";
  printSummary(report, { write: (c) => void (out += c) });
  return out;
}

describe("printSummary 이미지 필터 요약", () => {
  it("이미지 없음으로 제외 N건(중요 표시로 유지 M건)을 출력한다", async () => {
    const out = await summary("live");
    expect(out).toContain("이미지 없음으로 제외 1건(중요 표시로 유지 1건)");
    expect(out).toContain("이미지 필요");
  });
  it("필터를 껐으면 요약 줄을 내지 않는다", async () => {
    expect(await summary(undefined)).not.toContain("이미지 없음으로 제외");
  });
});

describe("printSummary 영상만 있음 요약", () => {
  it("영상만 있음 N건과 안내, 제목 줄에 영상만 태그를 낸다(중요 표시 유지 건수에는 세지 않는다)", async () => {
    const m = cand({ kind: "manual", url: "https://e.com/muse", title: "Muse Charm" });
    const collector: Collector = { name: "s", collect: async () => ({ collector: "s", candidates: [m], warnings: [] }) };
    const output = await runCollectors([collector], PERIOD, deps);
    const probe: ImageProbe = { status: "video-only", urls: [], videoUrls: ["https://v.test/a.mp4"], reason: "영상 1개" };
    const report = await buildReportWithImages({
      period: PERIOD, output, now: new Date(MID),
      imageProbe: { mode: "live", run: async () => new Map([[m.url, probe]]) },
    });
    let out = "";
    printSummary(report, { write: (c) => void (out += c) });
    expect(out).toContain("영상만 있음 1건: 에디터가 영상 한 장면을 캡처해 imageUrl로 쓰거나 다른 이미지를 찾으세요");
    expect(out).toContain("이미지 없음으로 제외 0건(중요 표시로 유지 0건)");
    expect(out).toContain("영상만");
    expect(out).not.toContain("이미지 필요");
  });
});
