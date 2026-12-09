// @vitest-environment node
import { describe, expect, it } from "vitest";
import { HttpError } from "../../../scripts/news-pipeline/http";
import {
  filterInformativeUrls,
  imageProbeSchema,
  judgeImageUrls,
  staticProbe,
} from "../../../scripts/news-pipeline/media/probe-rules";
import { probeCandidate, probeCandidates } from "../../../scripts/news-pipeline/media/probe";
import { fakeHttp } from "../../../scripts/news-pipeline/fixtures/test-helpers";
import type { Logger } from "../../../scripts/news-pipeline/types";
import { cand } from "./helpers";

const log: Logger = { info: () => undefined, warn: () => undefined, error: () => undefined };
const notFound = (url: string) => new HttpError("HTTP 404", 404, url);
const og = (u: string) => `<meta property="og:image" content="${u}">`;

describe("filterInformativeUrls (기계가 판정 가능한 제외만)", () => {
  it("svg, 로고·아이콘류, data URI, 트래킹 1x1, 이미지 아닌 확장자를 제외한다", () => {
    const { kept, excluded } = filterInformativeUrls([
      "https://a.test/hero.png",
      "https://a.test/x.svg",
      "https://a.test/assets/logo-dark.png",
      "https://a.test/favicon.ico",
      "https://a.test/img/Icon_256.png",
      "https://a.test/u/avatar/1.jpg",
      "https://a.test/sprite.png",
      "https://a.test/pixel.gif",
      "https://a.test/tracking/t.png",
      "https://a.test/t/1x1.gif",
      "https://a.test/clip.mp4",
      "data:image/png;base64,AAAA",
      "https://a.test/cdn/abc123?w=1200",
    ]);
    expect(kept).toEqual(["https://a.test/hero.png", "https://a.test/cdn/abc123?w=1200"]);
    expect(excluded).toHaveLength(11);
  });
  it("silicon 같은 단어 속 icon 글자 때문에 제외하지 않는다", () => {
    const { kept } = filterInformativeUrls(["https://a.test/silicon-valley-chip.jpg"]);
    expect(kept).toHaveLength(1);
  });
});

describe("judgeImageUrls", () => {
  it("남는 후보가 있으면 found, 최대 5개, 순서 유지", () => {
    const urls = Array.from({ length: 8 }, (_, i) => `https://a.test/${i}.jpg`);
    const r = judgeImageUrls(urls);
    expect(r.status).toBe("found");
    expect(r.urls).toEqual(urls.slice(0, 5));
  });
  it("후보가 없으면 none, 전부 제외되면 none+사유", () => {
    expect(judgeImageUrls([])).toMatchObject({ status: "none", urls: [] });
    const all = judgeImageUrls(["https://a.test/logo.png"]);
    expect(all.status).toBe("none");
    expect(all.reason).toMatch(/제외/);
  });
  it("스키마를 만족한다", () => {
    expect(imageProbeSchema.safeParse(judgeImageUrls(["https://a.test/a.jpg"])).success).toBe(true);
  });
});

describe("judgeImageUrls video-only", () => {
  it("이미지 후보가 없고 영상 URL이 있으면 video-only(urls 비어 있음, videoUrls 최대 5개)", () => {
    const videos = Array.from({ length: 7 }, (_, i) => `https://a.test/v${i}.mp4`);
    const r = judgeImageUrls([], videos);
    expect(r.status).toBe("video-only");
    expect(r.urls).toEqual([]);
    expect(r.videoUrls).toEqual(videos.slice(0, 5));
    expect(r.reason).toMatch(/영상/);
  });
  it("og:image가 영상 확장자뿐이면 video-only, 영상 URL로 옮겨 담는다", () => {
    const r = judgeImageUrls(["https://a.test/header.mp4"]);
    expect(r).toMatchObject({ status: "video-only", urls: [], videoUrls: ["https://a.test/header.mp4"] });
  });
  it("영상 URL이 중복돼도 한 번만 센다", () => {
    const r = judgeImageUrls(["https://a.test/h.webm"], ["https://a.test/h.webm", "https://a.test/h2.mov"]);
    expect(r.videoUrls).toEqual(["https://a.test/h.webm", "https://a.test/h2.mov"]);
  });
  it("이미지 후보가 하나라도 남으면 found(영상이 있어도)", () => {
    expect(judgeImageUrls(["https://a.test/a.jpg"], ["https://a.test/v.mp4"]).status).toBe("found");
  });
  it("이미지도 영상도 없으면 none, 로고만 있고 영상 없으면 none", () => {
    expect(judgeImageUrls([], [])).toMatchObject({ status: "none" });
    expect(judgeImageUrls(["https://a.test/logo.png"]).status).toBe("none");
  });
  it("스키마를 만족하고 videoUrls 없는 옛 형식도 통과한다", () => {
    expect(imageProbeSchema.safeParse(judgeImageUrls([], ["https://a.test/v.mp4"])).success).toBe(true);
    expect(imageProbeSchema.safeParse({ status: "none", urls: [], reason: "x" }).success).toBe(true);
  });
});

describe("staticProbe (네트워크 없이 판정)", () => {
  it("수동 imageUrl은 manual-imageUrl", () => {
    const c = cand({ kind: "manual", imageUrl: "https://img.test/a.png" });
    expect(staticProbe(c)).toEqual({ status: "found", urls: ["https://img.test/a.png"], reason: "manual-imageUrl" });
  });
  it("YouTube는 썸네일, GitHub는 소셜 이미지", () => {
    const yt = staticProbe(cand({ kind: "video", url: "https://www.youtube.com/watch?v=abcdefghijk" }));
    expect(yt).toMatchObject({ status: "found", reason: "youtube-thumbnail" });
    const gh = staticProbe(cand({ kind: "code", url: "https://github.com/o/r" }));
    expect(gh).toMatchObject({ status: "found", reason: "github-social" });
    expect(gh?.urls[0]).toContain("opengraph.githubassets.com");
  });
  it("그 밖의 후보는 null(페이지를 열어야 함)", () => {
    expect(staticProbe(cand())).toBeNull();
  });
});

describe("probeCandidate", () => {
  const robots404 = (url: string, body: string) => {
    if (url.endsWith("/robots.txt")) throw notFound(url);
    return body;
  };

  it("원문 HTML만 가져오고 이미지 본문은 받지 않는다", async () => {
    const http = fakeHttp((u) => robots404(u, og("/hero.png")));
    const r = await probeCandidate(cand({ url: "https://news.test/a" }), { http, log });
    expect(r).toMatchObject({ status: "found", urls: ["https://news.test/hero.png"] });
    expect(http.requests.map((q) => q.url)).toEqual(["https://news.test/robots.txt", "https://news.test/a"]);
  });
  it("og:image가 mp4뿐이면 video-only(none 아님), og:video·<video>도 영상으로 센다", async () => {
    const http = fakeHttp((u) => robots404(u, `${og("/hero.mp4")}<meta property="og:video" content="/clip.webm"><video src="/x.mov"></video>`));
    const r = await probeCandidate(cand({ url: "https://news.test/muse" }), { http, log });
    expect(r.status).toBe("video-only");
    expect(r.urls).toEqual([]);
    expect(r.videoUrls).toEqual(["https://news.test/clip.webm", "https://news.test/hero.mp4", "https://news.test/x.mov"]);
  });
  it("이미지와 영상이 함께 있으면 found", async () => {
    const http = fakeHttp((u) => robots404(u, `${og("/hero.png")}<meta property="og:video" content="/clip.mp4">`));
    expect((await probeCandidate(cand({ url: "https://news.test/b" }), { http, log })).status).toBe("found");
  });
  it("후보가 없거나 전부 제외면 none", async () => {
    const none = await probeCandidate(cand({ url: "https://news.test/a" }), { http: fakeHttp((u) => robots404(u, "<html></html>")), log });
    expect(none.status).toBe("none");
    const logoOnly = await probeCandidate(cand({ url: "https://news.test/b" }), { http: fakeHttp((u) => robots404(u, og("/logo.png"))), log });
    expect(logoOnly.status).toBe("none");
  });
  it("페이지 4xx/5xx/타임아웃은 none이 아니라 error + 사유", async () => {
    const e404 = fakeHttp((u) => {
      if (u.endsWith("/robots.txt")) throw notFound(u);
      throw new HttpError("HTTP 503", 503, u);
    });
    const r = await probeCandidate(cand({ url: "https://news.test/a" }), { http: e404, log });
    expect(r.status).toBe("error");
    expect(r.reason).toMatch(/503/);
    const timeout = fakeHttp((u) => {
      if (u.endsWith("/robots.txt")) throw notFound(u);
      throw new HttpError("요청 실패: 타임아웃(15000ms)", 0, u);
    });
    expect((await probeCandidate(cand({ url: "https://news.test/b" }), { http: timeout, log })).status).toBe("error");
  });
  it("robots 불허·확인 불가는 error(none 아님)", async () => {
    const deny = fakeHttp((u) => (u.endsWith("/robots.txt") ? "User-agent: *\nDisallow: /" : "never"));
    const r = await probeCandidate(cand({ url: "https://news.test/a" }), { http: deny, log });
    expect(r.status).toBe("error");
    expect(deny.requests.map((q) => q.url)).toEqual(["https://news.test/robots.txt"]);
    const unknown = fakeHttp((u) => {
      throw new HttpError("HTTP 500", 500, u);
    });
    expect((await probeCandidate(cand({ url: "https://news.test/b" }), { http: unknown, log })).status).toBe("error");
  });
  it("정적 판정이 가능한 후보는 페이지를 열지 않는다", async () => {
    const http = fakeHttp(() => {
      throw new Error("호출되면 안 됨");
    });
    const r = await probeCandidate(cand({ kind: "code", url: "https://github.com/o/r" }), { http, log });
    expect(r.reason).toBe("github-social");
    expect(http.requests).toHaveLength(0);
  });
  it("해커뉴스·reddit 자체 페이지는 none", async () => {
    const http = fakeHttp(() => "x");
    const r = await probeCandidate(cand({ url: "https://news.ycombinator.com/item?id=1" }), { http, log });
    expect(r.status).toBe("none");
    expect(http.requests).toHaveLength(0);
  });
  it("사설 호스트는 error", async () => {
    const http = fakeHttp(() => "x");
    expect((await probeCandidate(cand({ url: "http://localhost/a" }), { http, log })).status).toBe("error");
    expect(http.requests).toHaveLength(0);
  });
});

describe("probeCandidates", () => {
  it("URL을 키로 한 맵을 돌려주고 동시 실행 수를 제한한다", async () => {
    let active = 0;
    let peak = 0;
    const http = fakeHttp(async (u) => {
      if (u.endsWith("/robots.txt")) throw notFound(u);
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 5));
      active -= 1;
      return og("/h.png");
    });
    const cs = Array.from({ length: 8 }, (_, i) => cand({ url: `https://h${i}.test/a` }));
    const map = await probeCandidates(cs, { http, log }, { concurrency: 3 });
    expect(map.size).toBe(8);
    expect(peak).toBeLessThanOrEqual(3);
    expect(map.get("https://h0.test/a")?.status).toBe("found");
  });
  it("한 후보의 예기치 못한 예외도 error로 격리한다", async () => {
    const http = fakeHttp((u) => {
      if (u.endsWith("/robots.txt")) throw notFound(u);
      if (u.includes("bad")) throw new TypeError("boom");
      return og("/h.png");
    });
    const map = await probeCandidates([cand({ url: "https://x.test/bad" }), cand({ url: "https://x.test/ok" })], { http, log });
    expect(map.get("https://x.test/bad")?.status).toBe("error");
    expect(map.get("https://x.test/ok")?.status).toBe("found");
  });
});
