// @vitest-environment node
import { describe, expect, it } from "vitest";
import { extractImageUrls, extractVideoUrls, githubSocialImage, youtubeEmbedInfo, youtubeVideoId } from "../../../scripts/news-pipeline/media/extract";

const BASE = "https://example.com/blog/post";

describe("extractImageUrls", () => {
  it("og:image와 twitter:image를 순서대로 뽑고 상대 URL을 절대화한다", () => {
    const html = `<head>
      <meta name="twitter:image" content="https://cdn.example.com/t.png">
      <meta property="og:image" content="/img/og.png">
    </head>`;
    expect(extractImageUrls(html, BASE)).toEqual([
      { url: "https://example.com/img/og.png", origin: "og-image" },
      { url: "https://cdn.example.com/t.png", origin: "twitter-image" },
    ]);
  });

  it("data: 와 http(s) 아닌 URL을 제외하고 중복을 제거한다", () => {
    const html = `
      <meta property="og:image" content="data:image/png;base64,AAAA">
      <meta property="og:image" content="javascript:alert(1)">
      <meta property="og:image" content="/a.png">
      <meta name="twitter:image" content="https://example.com/a.png">
      <link rel="image_src" href="/a.png?x=1&amp;y=2">`;
    expect(extractImageUrls(html, BASE).map((r) => r.url)).toEqual([
      "https://example.com/a.png",
      "https://example.com/a.png?x=1&y=2",
    ]);
  });

  it("속성 순서·작은따옴표·대소문자가 달라도 읽고, 없으면 빈 배열", () => {
    expect(extractImageUrls(`<META CONTENT='/x.jpg' PROPERTY='og:image' />`, BASE)).toHaveLength(1);
    expect(extractImageUrls("<html></html>", BASE)).toEqual([]);
  });
});

describe("YouTube 임베드 정보", () => {
  const id = "dQw4w9WgXcQ";
  it.each([
    `https://www.youtube.com/watch?v=${id}&t=3`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `https://m.youtube.com/watch?v=${id}`,
  ])("%s 에서 videoId를 뽑는다", (url) => {
    expect(youtubeVideoId(url)).toBe(id);
  });

  it("임베드·썸네일·시청 URL을 만든다", () => {
    expect(youtubeEmbedInfo(`https://youtu.be/${id}`)).toEqual({
      videoId: id,
      embedUrl: `https://www.youtube.com/embed/${id}`,
      watchUrl: `https://www.youtube.com/watch?v=${id}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    });
  });

  it("영상이 아닌 URL은 null", () => {
    expect(youtubeEmbedInfo("https://www.youtube.com/@channel")).toBeNull();
    expect(youtubeEmbedInfo("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(youtubeEmbedInfo("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeEmbedInfo("not a url")).toBeNull();
  });
});

describe("githubSocialImage", () => {
  it("저장소 URL이면 opengraph 이미지를 돌려준다", () => {
    expect(githubSocialImage("https://github.com/vercel/next.js/issues/1")).toBe(
      "https://opengraph.githubassets.com/1/vercel/next.js",
    );
    expect(githubSocialImage("https://github.com/a/b.git")).toBe("https://opengraph.githubassets.com/1/a/b");
  });
  it("저장소가 아니면 null", () => {
    expect(githubSocialImage("https://github.com/topics/ai")).toBeNull();
    expect(githubSocialImage("https://github.com/vercel")).toBeNull();
    expect(githubSocialImage("https://gitlab.com/a/b")).toBeNull();
  });
});

describe("extractVideoUrls", () => {
  it("og:video 계열, <video src>, <source src>, 영상 확장자 og:image를 뽑는다(상대 URL 절대화, 중복 제거)", () => {
    const html = `<head>
      <meta property="og:video" content="https://cdn.example.com/a.mp4">
      <meta property="og:video:url" content="/v/b.webm">
      <meta property="og:video:secure_url" content="https://cdn.example.com/a.mp4">
      <meta property="og:image" content="https://cdn.example.com/header.mp4?x=1">
      <meta property="og:image" content="https://cdn.example.com/still.png">
    </head><body>
      <video src="/clips/c.mov" poster="/p.jpg"></video>
      <video><source src='/clips/d.mp4' type="video/mp4"></video>
    </body>`;
    expect(extractVideoUrls(html, BASE)).toEqual([
      "https://cdn.example.com/a.mp4",
      "https://example.com/v/b.webm",
      "https://cdn.example.com/header.mp4?x=1",
      "https://example.com/clips/c.mov",
      "https://example.com/clips/d.mp4",
    ]);
  });
  it("http(s)가 아니거나 data: 인 URL은 버리고, 영상이 없으면 빈 배열", () => {
    const html = `<meta property="og:video" content="javascript:alert(1)"><video src="data:video/mp4;base64,AAAA"></video>`;
    expect(extractVideoUrls(html, BASE)).toEqual([]);
    expect(extractVideoUrls("<html></html>", BASE)).toEqual([]);
  });
  it("기존 이미지 추출 결과는 바꾸지 않는다(영상 확장자 og:image도 이미지 후보로는 그대로 남는다)", () => {
    const html = `<meta property="og:image" content="https://cdn.example.com/header.mp4">`;
    expect(extractImageUrls(html, BASE).map((r) => r.url)).toEqual(["https://cdn.example.com/header.mp4"]);
  });
});
