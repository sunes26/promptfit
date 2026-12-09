// @vitest-environment node
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "../../../scripts/news-pipeline/http";
import { collectMedia } from "../../../scripts/news-pipeline/media/collect-media";
import {
  LICENSE_NOTICE,
  mediaManifestSchema,
  type BinaryHttpClient,
  type MediaDeps,
} from "../../../scripts/news-pipeline/media/types";
import { makePng } from "../../../scripts/news-pipeline/fixtures/media-fixtures";
import { fakeHttp, NOW } from "../../../scripts/news-pipeline/fixtures/test-helpers";
import { mediaReportSchema, type MediaReportInput } from "../../../scripts/news-pipeline/media/report-rows";
import type { Candidate } from "../../../scripts/news-pipeline/types";
import { cand } from "./helpers";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "media-collect-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function report(cands: Candidate[]): MediaReportInput {
  return { weekKey: "2026-W49", shortlist: cands.map((candidate, i) => ({ rank: i + 1, candidate })) };
}

function deepFreeze<T>(o: T): T {
  if (o && typeof o === "object") {
    Object.values(o).forEach(deepFreeze);
    Object.freeze(o);
  }
  return o;
}

const page = (img: string) => `<meta property="og:image" content="${img}">`;
const notFound = (url: string) => new HttpError("HTTP 404", 404, url);

function setup(handler: (url: string) => string, binary?: (url: string) => Uint8Array | Error) {
  const http = fakeHttp((url) => {
    if (url.endsWith("/robots.txt")) throw notFound(url);
    return handler(url);
  });
  const calls: string[] = [];
  const bin: BinaryHttpClient = {
    async getBinary(url) {
      calls.push(url);
      const r = binary ? binary(url) : makePng(calls.length);
      if (r instanceof Error) throw r;
      return { bytes: r, contentType: "image/png" };
    },
  };
  const warns: string[] = [];
  const deps: MediaDeps = {
    http,
    binary: bin,
    log: { info: () => undefined, warn: (m) => void warns.push(m), error: () => undefined },
    now: () => NOW,
    dir,
  };
  return { http, calls, deps, warns };
}

describe("collectMedia", () => {
  it("기사에서 og:image를 받아 저장하고 licenseStatus는 unverified다", async () => {
    const { deps, calls } = setup(() => page("/hero.png"));
    const m = await collectMedia(
      report([cand({ url: "https://openai.com/news/a", source: "OpenAI News" })]),
      deps,
    );
    expect(calls).toEqual(["https://openai.com/hero.png"]);
    expect(m.items).toHaveLength(1);
    expect(m.items[0]).toMatchObject({
      kind: "image",
      origin: "og-image",
      credit: "OpenAI News",
      creditUrl: "https://openai.com/news/a",
      licenseStatus: "unverified",
      sourceUrl: "https://openai.com/hero.png",
    });
    expect(m.licenseNotice).toBe(LICENSE_NOTICE);
    expect(await readdir(dir)).toEqual([m.items[0].localPath]);
    expect(() => mediaManifestSchema.parse(JSON.parse(JSON.stringify(m)))).not.toThrow();
  });

  it("YouTube는 임베드 정보와 썸네일만 기록하고 영상은 받지 않는다", async () => {
    const { deps, calls, http } = setup(() => page("/x.png"));
    const url = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    const m = await collectMedia(report([cand({ url, kind: "video", source: "YT", author: "채널" })]), deps);
    const video = m.items.find((i) => i.kind === "video-embed");
    expect(video?.video).toMatchObject({
      videoId: "dQw4w9WgXcQ",
      embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
      channel: "채널",
    });
    expect(video?.localPath).toBeUndefined();
    expect(calls).toEqual(["https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg"]);
    expect(m.items.find((i) => i.origin === "youtube-thumbnail")).toBeDefined();
    expect(calls.some((u) => /\.(mp4|webm|m3u8)|googlevideo/.test(u))).toBe(false);
    expect(http.requests.map((r) => r.url).every((u) => u.endsWith("/robots.txt"))).toBe(true);
  });

  it("GitHub 저장소는 소셜 이미지를 쓴다", async () => {
    const { deps, calls } = setup(() => "");
    const m = await collectMedia(
      report([cand({ url: "https://github.com/vercel/next.js", source: "github" })]),
      deps,
    );
    expect(calls).toEqual(["https://opengraph.githubassets.com/1/vercel/next.js"]);
    expect(m.items[0].origin).toBe("github-social");
  });

  it("해커뉴스·reddit 링크는 건너뛰고 사유를 남긴다", async () => {
    const { deps, calls } = setup(() => page("/x.png"));
    const m = await collectMedia(
      report([
        cand({ url: "https://news.ycombinator.com/item?id=1" }),
        cand({ url: "https://www.reddit.com/r/x/comments/1" }),
      ]),
      deps,
    );
    expect(m.items).toHaveLength(0);
    expect(m.skipped.map((s) => s.reason).join()).toMatch(/해커뉴스.*reddit/);
    expect(calls).toHaveLength(0);
  });

  it("robots가 기사 페이지를 막으면 HTML도 이미지도 요청하지 않는다", async () => {
    const http = fakeHttp((url) =>
      url.endsWith("/robots.txt") ? "User-agent: *\nDisallow: /news/" : page("/x.png"),
    );
    const { deps, calls } = setup(() => "");
    const m = await collectMedia(report([cand({ url: "https://a.com/news/1" })]), { ...deps, http });
    expect(m.items).toHaveLength(0);
    expect(m.skipped[0].reason).toContain("robots");
    expect(http.requests.map((r) => r.url)).toEqual(["https://a.com/robots.txt"]);
    expect(calls).toHaveLength(0);
  });

  it("후보 하나가 실패해도 나머지는 계속 처리한다", async () => {
    const { deps, warns } = setup((url) => {
      if (url.includes("boom")) throw new HttpError("HTTP 500", 500, url);
      return page("/ok.png");
    });
    const m = await collectMedia(
      report([cand({ url: "https://boom.com/a" }), cand({ url: "https://fine.com/a" })]),
      deps,
    );
    expect(m.items.map((i) => i.candidateUrl)).toEqual(["https://fine.com/a"]);
    expect(m.skipped[0]).toMatchObject({ url: "https://boom.com/a" });
    expect(m.skipped[0].reason).toContain("처리 실패");
    expect(warns).toHaveLength(1);
  });

  it("첫 이미지가 위장 파일이면 다음 후보 이미지를 시도하되 후보당 1장만 채택한다", async () => {
    const { deps, calls } = setup(
      () => `${page("/fake.png")}${page("/real.png")}${page("/extra.png")}`,
      (url) => (url.endsWith("fake.png") ? new TextEncoder().encode("<html>no</html>") : makePng(9)),
    );
    const m = await collectMedia(report([cand({ url: "https://a.com/p" })]), deps);
    expect(m.items).toHaveLength(1);
    expect(m.items[0].sourceUrl).toBe("https://a.com/real.png");
    expect(m.skipped.map((s) => s.url)).toEqual(["https://a.com/fake.png"]);
    expect(calls).toHaveLength(2);
  });

  it("top을 주지 않으면 입력 보고서의 항목 전부를 처리한다(10건 초과 포함)", async () => {
    const { deps } = setup(() => page("/x.png"));
    const urls = Array.from({ length: 12 }, (_, i) => `https://a.com/${i}`);
    const m = await collectMedia(report(urls.map((url) => cand({ url }))), deps);
    expect(m.items).toHaveLength(12);
  });

  it("옛 형식(top)과 새 형식(shortlist)을 모두 읽는다", async () => {
    const row = { rank: 1, candidate: cand({ url: "https://a.com/old" }) };
    expect(mediaReportSchema.safeParse({ weekKey: "2026-W49", top: [row] }).success).toBe(true);
    const { deps } = setup(() => page("/x.png"));
    const m = await collectMedia({ weekKey: "2026-W49", top: [row] }, deps);
    expect(m.items.map((i) => i.candidateUrl)).toEqual(["https://a.com/old"]);
  });

  it("--top 만큼의 후보만 처리하고 입력 리포트는 바꾸지 않는다", async () => {
    const { deps } = setup(() => page("/x.png"));
    const input = deepFreeze(report([cand({ url: "https://a.com/1" }), cand({ url: "https://b.com/2" })]));
    const snapshot = JSON.stringify(input);
    const m = await collectMedia(input, deps, { top: 1, maxImagesPerCandidate: 1 });
    expect(m.items.map((i) => i.candidateUrl)).toEqual(["https://a.com/1"]);
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it("이미지 후보가 없으면 사유와 함께 건너뛴다", async () => {
    const { deps } = setup(() => "<html></html>");
    const m = await collectMedia(report([cand({ url: "https://a.com/p" })]), deps);
    expect(m.skipped[0].reason).toContain("이미지 후보 없음");
  });

  it("모든 항목이 unverified이고 스키마가 approved 외 값을 막지 않되 기본값은 unverified", () => {
    const parsed = mediaManifestSchema.parse({
      weekKey: "2026-W49",
      generatedAt: NOW.toISOString(),
      items: [
        {
          candidateUrl: "https://a.com/p",
          kind: "video-embed",
          sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          credit: "x",
          creditUrl: "https://a.com/p",
          licenseNote: "",
          fetchedAt: NOW.toISOString(),
          origin: "youtube-embed",
          video: {
            videoId: "dQw4w9WgXcQ",
            embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
            watchUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            title: "t",
            channel: null,
          },
        },
      ],
      skipped: [],
    });
    expect(parsed.items[0].licenseStatus).toBe("unverified");
    expect(parsed.licenseNotice).toBe(LICENSE_NOTICE);
    expect(() =>
      mediaManifestSchema.parse({
        ...parsed,
        items: [{ ...parsed.items[0], localPath: "../../etc/passwd" }],
      }),
    ).toThrow();
  });
});

describe("크기·파일 시스템", () => {
  it("vi 사용 확인용: 같은 이미지는 한 파일만 만든다", async () => {
    const same = vi.fn(() => makePng(7));
    const { deps } = setup(() => page("/x.png"), same);
    await collectMedia(report([cand({ url: "https://a.com/1" }), cand({ url: "https://b.com/2" })]), deps);
    expect(await readdir(dir)).toHaveLength(1);
  });
});

describe("collectMedia: 에디터가 지정한 imageUrl", () => {
  const manual = (over: Partial<Candidate> = {}) =>
    cand({
      kind: "manual",
      source: "manual",
      url: "https://corp.test/press/a",
      imageUrl: "https://cdn.corp.test/photo.png",
      imageSource: "회사 보도자료 페이지",
      ...over,
    });

  it("페이지 파싱보다 우선해 imageUrl을 받고 imageSource를 manifest에 기록한다", async () => {
    const { deps, calls, http } = setup(() => page("/og.png"));
    const m = await collectMedia(report([manual()]), deps);
    expect(calls).toEqual(["https://cdn.corp.test/photo.png"]);
    expect(http.requests.map((r) => r.url)).not.toContain("https://corp.test/press/a");
    expect(m.items[0]).toMatchObject({
      kind: "image",
      origin: "manual-image",
      sourceUrl: "https://cdn.corp.test/photo.png",
      imageSource: "회사 보도자료 페이지",
      licenseStatus: "unverified",
    });
    expect(() => mediaManifestSchema.parse(JSON.parse(JSON.stringify(m)))).not.toThrow();
  });

  it("robots가 막으면 건너뛰고 사유를 남기며 페이지 이미지로 몰래 대체하지 않는다", async () => {
    const http = fakeHttp((url) => {
      if (url === "https://cdn.corp.test/robots.txt") return "User-agent: *\nDisallow: /";
      if (url.endsWith("/robots.txt")) throw notFound(url);
      return page("/og.png");
    });
    const calls: string[] = [];
    const deps: MediaDeps = {
      http,
      binary: {
        async getBinary(u) {
          calls.push(u);
          return { bytes: makePng(1), contentType: "image/png" };
        },
      },
      log: { info: () => undefined, warn: () => undefined, error: () => undefined },
      now: () => NOW,
      dir,
    };
    const m = await collectMedia(report([manual()]), deps);
    expect(m.items).toEqual([]);
    expect(calls).toEqual([]);
    expect(m.skipped).toHaveLength(1);
    expect(m.skipped[0]?.reason).toMatch(/수동 imageUrl/);
    expect(m.skipped[0]?.reason).toMatch(/robots/);
  });

  it("imageUrl이 없으면 기존처럼 페이지를 파싱한다(imageSource 키 없음)", async () => {
    const { deps, calls } = setup(() => page("/og.png"));
    const m = await collectMedia(report([cand({ url: "https://news.test/a" })]), deps);
    expect(calls).toEqual(["https://news.test/og.png"]);
    expect("imageSource" in (m.items[0] ?? {})).toBe(false);
  });
});
