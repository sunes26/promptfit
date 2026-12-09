// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ReportEntry } from "../../../scripts/news-pipeline/analyze";
import type { ImageProbe } from "../../../scripts/news-pipeline/media/probe-rules";
import {
  buildShortlist,
  buildShortlistWithImages,
  eligibleEntries,
  MIN_SCORE,
} from "../../../scripts/news-pipeline/shortlist";
import { cand } from "./helpers";

let seq = 0;
function entry(over: Partial<Omit<ReportEntry, "score">> & { total?: number } = {}): ReportEntry {
  seq += 1;
  const { total = 50, ...rest } = over;
  return {
    rank: seq,
    candidate: cand({ url: `https://s.test/${seq}` }),
    category: "product",
    promoType: "none",
    depth: "general",
    company: null,
    koreaRelated: false,
    isNewTech: false,
    manual: false,
    signals: { novelty: 0, innovation: 0, noveltyHits: [], innovationHits: [], decayed: false },
    clusterId: `c-${seq}`,
    clusterSize: 1,
    clusterUrls: [],
    independentSources: 1,
    metrics: {},
    score: {
      novelty: 0,
      innovation: 0,
      relevance: 0,
      crossMentions: 0,
      engagement: null,
      sourceTrust: 1,
      recency: 0,
      baseTotal: total,
      penalties: [],
      synergyBonus: 0,
      total,
      rationale: "",
    },
    ...rest,
  };
}
const ranked = (list: ReportEntry[]): ReportEntry[] =>
  [...list].sort((a, b) => b.score.total - a.score.total).map((e, i) => ({ ...e, rank: i + 1 }));

describe("buildShortlist", () => {
  it("하한 점수 미만은 제외하되 수동 제출·신기술은 포함", () => {
    const low = entry({ total: MIN_SCORE - 1 });
    const manual = entry({ total: 3, manual: true });
    const hot = entry({ total: 3, isNewTech: true, category: "new-tech" });
    const ok = entry({ total: MIN_SCORE });
    const out = buildShortlist(ranked([low, manual, hot, ok]));
    expect(out.map((r) => r.candidate.url).sort()).toEqual(
      [manual, hot, ok].map((r) => r.candidate.url).sort(),
    );
  });
  it("카테고리별 상위 8건(점수순), 수동·신기술은 상한과 무관하게 전부", () => {
    const many = Array.from({ length: 12 }, (_, i) => entry({ total: 90 - i, category: "tool" }));
    const extraManual = entry({ total: 36, manual: true, category: "tool" });
    const extraHot = entry({ total: 36, isNewTech: true, category: "tool" });
    const out = buildShortlist(ranked([...many, extraManual, extraHot]));
    const tools = out.filter((r) => r.group === "tool");
    expect(tools).toHaveLength(8 + 2);
    expect(out.map((r) => r.candidate.url)).toContain(extraManual.candidate.url);
    expect(out.map((r) => r.candidate.url)).toContain(extraHot.candidate.url);
    expect(out.map((r) => r.rank)).toEqual([...out.map((r) => r.rank)].sort((a, b) => a - b));
  });
  it("perCategory 옵션으로 상한을 바꾼다", () => {
    const list = ranked(Array.from({ length: 6 }, (_, i) => entry({ total: 80 - i })));
    expect(buildShortlist(list, { perCategory: 3 })).toHaveLength(3);
  });
  it("unknown은 '미분류' 묶음 상위 8건, 중복은 한 번만", () => {
    const unk = ranked(Array.from({ length: 10 }, (_, i) => entry({ total: 70 - i, category: "unknown" })));
    const out = buildShortlist(unk);
    expect(out).toHaveLength(8);
    expect(new Set(out.map((r) => r.candidate.url)).size).toBe(8);
    expect(out.every((r) => r.group === "unknown")).toBe(true);
  });
  it("입력을 바꾸지 않는다", () => {
    const list = Object.freeze(ranked([entry(), entry()]));
    expect(() => buildShortlist(list)).not.toThrow();
  });
});

const found: ImageProbe = { status: "found", urls: ["https://i.test/a.jpg"], reason: "이미지 후보 1개" };
const none: ImageProbe = { status: "none", urls: [], reason: "og:image 등 이미지 후보 없음" };
const errored: ImageProbe = { status: "error", urls: [], reason: "HTTP 503" };
const withUrl = (
  url: string,
  over: Partial<Omit<ReportEntry, "score">> & { total?: number } = {},
  c: Parameters<typeof cand>[0] = {},
): ReportEntry => entry({ ...over, candidate: cand({ url, title: `T ${url}`, ...c }) });

describe("eligibleEntries", () => {
  it("shortlist 입력 후보(하한 이상, 수동, 신기술)만 고른다", () => {
    const low = entry({ total: MIN_SCORE - 1 });
    const ok = entry({ total: MIN_SCORE });
    const manual = entry({ total: 1, manual: true });
    expect(eligibleEntries([low, ok, manual], MIN_SCORE)).toEqual([ok, manual]);
  });
});

describe("buildShortlistWithImages (이미지 하드 필터)", () => {
  it("found는 남기고 imageProbe를 붙인다", () => {
    const a = withUrl("https://s.test/a");
    const { rows, excludedForImage } = buildShortlistWithImages(ranked([a]), {
      probes: new Map([[a.candidate.url, found]]),
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.imageProbe).toEqual(found);
    expect(rows[0]?.needsImageSearch).toBeUndefined();
    expect(excludedForImage).toEqual([]);
  });

  it("none·error는 제외하고 {rank,title,url,reason}으로 남긴다(error는 image-probe-error)", () => {
    const a = withUrl("https://s.test/n", { total: 90 });
    const b = withUrl("https://s.test/e", { total: 80 });
    const c = withUrl("https://s.test/f", { total: 70 });
    const probes = new Map([
      [a.candidate.url, none],
      [b.candidate.url, errored],
      [c.candidate.url, found],
    ]);
    const { rows, excludedForImage } = buildShortlistWithImages(ranked([a, b, c]), { probes });
    expect(rows.map((r) => r.candidate.url)).toEqual([c.candidate.url]);
    expect(excludedForImage).toEqual([
      { rank: 1, title: a.candidate.title, url: a.candidate.url, reason: "no-image", detail: none.reason },
      {
        rank: 2,
        title: b.candidate.title,
        url: b.candidate.url,
        reason: "image-probe-error",
        detail: errored.reason,
      },
    ]);
  });

  it("important 수동 제출은 이미지가 없어도(none·error) 남기고 needsImageSearch를 붙인다", () => {
    const a = withUrl("https://s.test/a", { total: 3, manual: true }, { kind: "manual", important: true });
    const b = withUrl("https://s.test/b", { total: 3, manual: true }, { kind: "manual", important: true });
    const plain = withUrl("https://s.test/c", { total: 3, manual: true }, { kind: "manual" });
    const probes = new Map([
      [a.candidate.url, none],
      [b.candidate.url, errored],
      [plain.candidate.url, none],
    ]);
    const { rows, excludedForImage } = buildShortlistWithImages(ranked([a, b, plain]), { probes });
    expect(rows.map((r) => r.candidate.url).sort()).toEqual([a.candidate.url, b.candidate.url].sort());
    expect(rows.every((r) => r.needsImageSearch === true)).toBe(true);
    expect(rows.find((r) => r.candidate.url === b.candidate.url)?.imageProbe?.status).toBe("error");
    expect(excludedForImage.map((e) => e.url)).toEqual([plain.candidate.url]);
  });

  it("important 아닌 수동 제출은 error(페이지를 못 열음)만으로 빼지 않고 error 상태로 남긴다(none은 제외)", () => {
    const err = withUrl("https://s.test/err", { total: 3, manual: true }, { kind: "manual" });
    const nothing = withUrl("https://s.test/none", { total: 3, manual: true }, { kind: "manual" });
    const probes = new Map([
      [err.candidate.url, errored],
      [nothing.candidate.url, none],
    ]);
    const { rows, excludedForImage } = buildShortlistWithImages(ranked([err, nothing]), { probes });
    expect(rows.map((r) => r.candidate.url)).toEqual([err.candidate.url]);
    expect(rows[0]?.imageProbe?.status).toBe("error");
    expect(rows[0]?.needsImageSearch).toBeUndefined();
    expect(excludedForImage.map((e) => e.url)).toEqual([nothing.candidate.url]);
  });

  it("이미지 없는 후보가 카테고리 상한 자리를 차지하지 않는다(필터 뒤에 상한 적용)", () => {
    const list = Array.from({ length: 5 }, (_, i) => withUrl(`https://s.test/${i}`, { total: 90 - i }));
    const probes = new Map(list.map((e, i) => [e.candidate.url, i < 2 ? none : found] as const));
    const { rows } = buildShortlistWithImages(ranked(list), { perCategory: 2, probes });
    expect(rows.map((r) => r.candidate.url)).toEqual([list[2], list[3]].map((e) => e?.candidate.url));
  });

  it("probes가 없으면 필터하지 않고 imageProbe 키도 만들지 않는다", () => {
    const list = ranked([withUrl("https://s.test/a"), withUrl("https://s.test/b")]);
    const { rows, excludedForImage } = buildShortlistWithImages(list);
    expect(rows).toEqual(buildShortlist(list));
    expect(rows.every((r) => !("imageProbe" in r))).toBe(true);
    expect(excludedForImage).toEqual([]);
  });

  it("탐지 결과가 없는 후보는 보수적으로 남긴다", () => {
    const a = withUrl("https://s.test/a");
    const { rows } = buildShortlistWithImages(ranked([a]), { probes: new Map() });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.imageProbe).toBeUndefined();
  });

  it("입력 entries와 probes를 바꾸지 않는다", () => {
    const a = withUrl("https://s.test/a");
    const entries = Object.freeze(ranked([a]));
    const probes = new Map([[a.candidate.url, none]]);
    expect(() => buildShortlistWithImages(entries, { probes })).not.toThrow();
    expect(probes.size).toBe(1);
  });

  describe("video-only", () => {
    const videoOnly: ImageProbe = {
      status: "video-only",
      urls: [],
      videoUrls: ["https://v.test/clip.mp4"],
      reason: "이미지 후보 없음, 영상 1개",
    };
    it("제외하지 않고 남기며 needsImageSearch와 imageProbe(videoUrls 포함)를 붙인다(비수동·중요 아님도)", () => {
      const a = withUrl("https://s.test/muse", { total: 80 });
      const { rows, excludedForImage } = buildShortlistWithImages(ranked([a]), {
        probes: new Map([[a.candidate.url, videoOnly]]),
      });
      expect(excludedForImage).toEqual([]);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.needsImageSearch).toBe(true);
      expect(rows[0]?.imageProbe).toEqual(videoOnly);
    });
    it("수동 제출과 important 여부와 무관하게 같은 처리", () => {
      const m = withUrl("https://s.test/m", { total: 5, manual: true });
      const v = withUrl("https://s.test/v", { total: 70 }, { important: true });
      const { rows, excludedForImage } = buildShortlistWithImages(ranked([m, v]), {
        probes: new Map([[m.candidate.url, videoOnly], [v.candidate.url, videoOnly]]),
      });
      expect(excludedForImage).toEqual([]);
      expect(rows.every((r) => r.needsImageSearch === true && r.imageProbe?.status === "video-only")).toBe(true);
    });
    it("카테고리별 상한은 video-only 후보도 한 자리로 센다", () => {
      const list = Array.from({ length: 3 }, (_, i) => withUrl(`https://s.test/c${i}`, { total: 90 - i }));
      const probes = new Map(list.map((e) => [e.candidate.url, videoOnly] as const));
      expect(buildShortlistWithImages(ranked(list), { perCategory: 2, probes }).rows).toHaveLength(2);
    });
  });
});
