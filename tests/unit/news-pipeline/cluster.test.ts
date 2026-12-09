// @vitest-environment node
import { describe, expect, it } from "vitest";
import { analyzeCandidates } from "../../../scripts/news-pipeline/analyze";
import { clusterCandidates, independentSourceCount, mergeMetrics, repoKeyOf } from "../../../scripts/news-pipeline/cluster";
import { cand, PERIOD } from "./helpers";

const hn = (url: string, points: number, title = "Discussion") =>
  cand({ source: "hackernews", kind: "community", tier: 3, url, title, metrics: { points, comments: 10 } });

describe("묶기 1단계(룰)", () => {
  it("같은 URL을 가리키는 커뮤니티 글은 공식 글에 묶이고 대표는 출처 등급이 높은 쪽", () => {
    const official = cand({ source: "OpenAI News", url: "https://openai.com/index/foo", title: "Foo" });
    const post = hn("https://openai.com/index/foo?utm_source=hn", 250);
    const [cl, ...rest] = clusterCandidates([post, official]);
    expect(rest).toEqual([]);
    expect(cl?.representative.source).toBe("OpenAI News");
    expect(cl?.members).toHaveLength(2);
  });
  it("제목의 제품명+버전 키가 같으면 묶는다, 다르면 안 묶는다", () => {
    const a = cand({ url: "https://a.test/1", source: "A", title: "Welcome Qwen 4: on-device" });
    const b = cand({ url: "https://b.test/2", source: "B", tier: 2, title: "Qwen 4 released today" });
    const c = cand({ url: "https://c.test/3", source: "C", title: "Qwen 3 notes" });
    const out = clusterCandidates([a, b, c]);
    expect(out.map((x) => x.members.length).sort()).toEqual([1, 2]);
  });
  it("같은 저장소 URL(하위 경로 포함)을 묶는다", () => {
    expect(repoKeyOf("https://github.com/Foo/Bar/releases")).toBe("foo/bar");
    expect(repoKeyOf("https://github.com/topics/llm")).toBeNull();
    expect(repoKeyOf("https://example.com/foo/bar")).toBeNull();
    const repo = cand({ kind: "code", tier: 3, source: "github", url: "https://github.com/foo/bar", title: "foo/bar" });
    const post = hn("https://github.com/foo/bar/", 80, "Show HN: Bar");
    expect(clusterCandidates([repo, post])).toHaveLength(1);
  });
  it("묶음 합산: 반응 합, 독립 출처 수(같은 소스는 1곳)", () => {
    const m = [hn("https://x.test/a", 100), cand({ source: "A", url: "https://x.test/a2" })];
    expect(mergeMetrics(m)).toEqual({ points: 100, comments: 10 });
    expect(independentSourceCount([...m, hn("https://y.test/b", 5)])).toBe(2);
    expect(mergeMetrics([cand()])).toEqual({});
  });
  it("입력 배열과 후보를 바꾸지 않는다", () => {
    const input = Object.freeze([cand({ url: "https://z.test/1" }), cand({ url: "https://z.test/2" })]);
    expect(() => clusterCandidates(input)).not.toThrow();
  });
});

describe("묶음이 점수에 미치는 영향", () => {
  const official = cand({ source: "OpenAI News", company: "OpenAI", url: "https://openai.com/index/gpt-9", title: "Introducing GPT-9", publishedAt: PERIOD.end.toISOString() });
  const post = hn("https://openai.com/index/gpt-9", 450, "GPT-9 is out");
  const other = cand({ source: "Hugging Face Blog", url: "https://huggingface.co/blog/gpt9", title: "GPT-9 explained", tier: 2 });

  it("대표 하나만 남고 접힘 수·clusterSize·합산 반응이 기록된다", () => {
    const { entries, folded } = analyzeCandidates([official, post, other], PERIOD);
    expect(entries).toHaveLength(1);
    expect(folded).toBe(2);
    const e = entries[0]!;
    expect(e.candidate.source).toBe("OpenAI News");
    expect(e.clusterSize).toBe(3);
    expect(e.clusterUrls).toHaveLength(2);
    expect(e.metrics.points).toBe(450);
    expect(e.independentSources).toBe(3);
  });
  it("교차 언급 3곳(0.8)에 HN 450점이라 한 단계 올려 1.0, 혁신성 I4 적용, 반응이 점수에 들어간다", () => {
    const e = analyzeCandidates([official, post, other], PERIOD).entries[0]!;
    expect(e.score.crossMentions).toBe(1);
    expect(e.signals.innovationHits).toContain("I4");
    expect(e.score.engagement).not.toBeNull();
  });
  it("수동 제출이 묶음에 있으면 manual 표지가 대표에 남는다", () => {
    const m = cand({ source: "manual", kind: "manual", tier: 1, url: "https://openai.com/index/gpt-9", title: "GPT-9" });
    const e = analyzeCandidates([post, m], PERIOD).entries[0]!;
    expect(e.manual).toBe(true);
  });
});
