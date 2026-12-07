// @vitest-environment node
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { candidateSchema } from "../../../scripts/news-pipeline/types";
import { createYoutubeCollector } from "../../../scripts/news-pipeline/collectors/youtube";
import { PERIOD_W49, fakeHttp, fixture, makeDeps } from "../../../scripts/news-pipeline/fixtures/test-helpers";

const KEY = "AIzaFAKEKEY-123";
const playlist = JSON.parse(fixture("youtube-playlist-items.json")) as unknown;
const videos = JSON.parse(fixture("youtube-videos.json")) as unknown;

function channelsFile(channels: unknown[]): string {
  const path = join(mkdtempSync(join(tmpdir(), "np-yt-")), "channels.json");
  writeFileSync(path, JSON.stringify({ version: 1, channels }));
  return path;
}
const ch = (extra: object = {}) => ({ name: "Chan", channelId: "UCP7jMXSY2xbc3KCAE0MHQ-A", tier: 1, enabled: true, ...extra });
const route = (url: string): unknown => (url.includes("/playlistItems") ? playlist : videos);

describe("youtubeCollector", () => {
  it("키가 없으면 skipped이고 요청하지 않는다", async () => {
    const http = fakeHttp(route);
    const r = await createYoutubeCollector(channelsFile([ch()])).collect(PERIOD_W49, makeDeps(http, {}));
    expect(r).toEqual({ collector: "youtube", candidates: [], skipped: "YOUTUBE_API_KEY 환경변수가 없어 건너뜀", warnings: [] });
    expect(http.requests).toHaveLength(0);
  });

  it("업로드 재생목록(UC→UU)을 조회하고 기간 내 영상만, 조회수·좋아요를 붙인다", async () => {
    const http = fakeHttp(route);
    const r = await createYoutubeCollector(channelsFile([ch({ tier: 2 })])).collect(PERIOD_W49, makeDeps(http, { YOUTUBE_API_KEY: KEY }));
    expect(r.candidates).toHaveLength(1);
    expect(r.candidates[0]).toMatchObject({
      source: "YouTube Chan", kind: "video", tier: 2, author: "Chan",
      url: "https://www.youtube.com/watch?v=vid00000001",
      title: "How AI agents plan tasks", publishedAt: "2026-12-02T08:00:00.000Z",
      metrics: { views: 125000, likes: 4200, comments: 310 }, language: "en",
    });
    const first = new URL(http.requests[0].url);
    expect(first.searchParams.get("playlistId")).toBe("UUP7jMXSY2xbc3KCAE0MHQ-A");
    expect(first.searchParams.get("part")).toBe("snippet,contentDetails");
    expect(new URL(http.requests[1].url).searchParams.get("id")).toBe("vid00000001");
    r.candidates.forEach((c) => expect(candidateSchema.safeParse(c).success).toBe(true));
  });

  it("enabled:false 채널은 건너뛴다", async () => {
    const http = fakeHttp(route);
    const r = await createYoutubeCollector(channelsFile([ch({ enabled: false })])).collect(PERIOD_W49, makeDeps(http, { YOUTUBE_API_KEY: KEY }));
    expect(http.requests).toHaveLength(0);
    expect(r.candidates).toEqual([]);
  });

  it("에러 메시지·warnings·로그에 API 키가 노출되지 않는다", async () => {
    const http = fakeHttp((url) => {
      throw new Error(`GET ${url} failed: 403`);
    });
    const deps = makeDeps(http, { YOUTUBE_API_KEY: KEY });
    const r = await createYoutubeCollector(channelsFile([ch(), ch({ name: "B" })])).collect(PERIOD_W49, deps);
    expect(r.warnings).toHaveLength(2);
    const all = [...r.warnings, ...deps.logs].join("\n");
    expect(all).not.toContain(KEY);
    expect(all).not.toContain(encodeURIComponent(KEY));
    expect(all).toContain("***");
  });

  it("통계 조회가 실패해도 조회수 없이 후보를 유지한다", async () => {
    const http = fakeHttp((url) => {
      if (url.includes("/videos")) throw new Error(`boom ${url}`);
      return playlist;
    });
    const r = await createYoutubeCollector(channelsFile([ch()])).collect(PERIOD_W49, makeDeps(http, { YOUTUBE_API_KEY: KEY }));
    expect(r.candidates).toHaveLength(1);
    expect(r.candidates[0].metrics).toEqual({});
    expect(r.warnings.join("\n")).not.toContain(KEY);
  });

  it("스키마 위반 항목은 건너뛴다", async () => {
    const http = fakeHttp((url) => (url.includes("/playlistItems") ? { items: [{ snippet: {} }] } : videos));
    const r = await createYoutubeCollector(channelsFile([ch()])).collect(PERIOD_W49, makeDeps(http, { YOUTUBE_API_KEY: KEY }));
    expect(r.candidates).toEqual([]);
    expect(r.warnings.some((w) => w.includes("[0]"))).toBe(true);
  });
});
