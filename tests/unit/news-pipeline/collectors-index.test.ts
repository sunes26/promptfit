// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createCollectors } from "../../../scripts/news-pipeline/collectors";
import { candidateSchema } from "../../../scripts/news-pipeline/types";
import { createFixtureHttp } from "../../../scripts/news-pipeline/fixtures/fixture-http";
import { PERIOD_W49, makeDeps } from "../../../scripts/news-pipeline/fixtures/test-helpers";

describe("createCollectors", () => {
  it("순서가 manual, rss, hackernews, github, youtube", () => {
    expect(createCollectors().map((c) => c.name)).toEqual(["manual", "rss", "hackernews", "github", "youtube"]);
  });

  it("픽스처 HTTP로 전부 돌려도 throw하지 않고 모든 후보가 candidateSchema 통과(키 없으면 youtube만 skipped)", async () => {
    const deps = makeDeps(createFixtureHttp(), {});
    const results = [];
    for (const c of createCollectors()) results.push(await c.collect(PERIOD_W49, deps));
    expect(results.map((r) => r.collector)).toEqual(["manual", "rss", "hackernews", "github", "youtube"]);
    expect(results.find((r) => r.collector === "youtube")?.skipped).toBeTruthy();
    expect(results.find((r) => r.collector === "rss")?.candidates.length).toBeGreaterThan(0);
    expect(results.find((r) => r.collector === "hackernews")?.candidates.length).toBeGreaterThan(0);
    expect(results.find((r) => r.collector === "github")?.candidates.length).toBeGreaterThan(0);
    for (const r of results) r.candidates.forEach((c) => expect(candidateSchema.safeParse(c).success).toBe(true));
  });

  it("YOUTUBE_API_KEY가 있으면 픽스처로 영상 후보를 만든다", async () => {
    const deps = makeDeps(createFixtureHttp(), { YOUTUBE_API_KEY: "k" });
    const yt = createCollectors().find((c) => c.name === "youtube");
    const r = await yt!.collect(PERIOD_W49, deps);
    expect(r.skipped).toBeUndefined();
    expect(r.candidates.length).toBeGreaterThan(0);
    expect(r.candidates.every((c) => c.kind === "video")).toBe(true);
  });
});
