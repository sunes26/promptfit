import { describe, expect, it } from "vitest";
import { newsItemSchema, newsMediaSchema, newsWeekSchema } from "@/lib/news/schema";

const validItem = {
  id: 1,
  media: { type: "neural-graph", label: "리서치 하이라이트", badge: "KEY ISSUE" },
  readTime: "1분 컷",
  source: "출처",
  sourceUrl: "https://example.com/article",
  title: "제목",
  subtitle: "부제",
  bullets: ["하나", "둘", "셋"],
  body: ["본문 문단"],
};

const validWeek = {
  slug: "2026-12-1w",
  label: "2026년 12월 1주차",
  shortLabel: "12월 1주차",
  publishedAt: "2026-12-07",
  period: { start: "2026-11-28", end: "2026-12-04" },
  title: "제목",
  description: "설명",
  readMinutes: 7,
  featuredItemId: 1,
  headlineItemIds: [1],
  items: [validItem],
};

describe("newsMediaSchema", () => {
  it("5종 미디어를 모두 통과시킨다", () => {
    const medias = [
      { type: "neural-graph", label: "a", badge: "b" },
      { type: "benchmark-chart", label: "a", badge: "b" },
      { type: "mcp-diagram", label: "a", badge: "b" },
      { type: "video", caption: "c", url: "https://www.youtube.com/watch?v=abc", duration: "01:24" },
      { type: "video", caption: "c", url: "https://youtu.be/abc" },
      { type: "text", label: "a", note: "n" },
    ];
    for (const media of medias) {
      expect(newsMediaSchema.safeParse(media).success).toBe(true);
    }
  });

  it("알 수 없는 미디어 타입은 거부한다", () => {
    expect(newsMediaSchema.safeParse({ type: "audio", label: "a" }).success).toBe(false);
  });

  it("필수 필드가 빠지면 거부한다", () => {
    expect(newsMediaSchema.safeParse({ type: "video", caption: "c", duration: "01:24" }).success).toBe(false);
    expect(newsMediaSchema.safeParse({ type: "video", caption: "c", url: "not a url" }).success).toBe(false);
  });
});

describe("newsItemSchema", () => {
  it("올바른 소식을 통과시킨다", () => {
    expect(newsItemSchema.safeParse(validItem).success).toBe(true);
  });

  it("불릿이 3개가 아니면 거부한다", () => {
    expect(newsItemSchema.safeParse({ ...validItem, bullets: ["a", "b"] }).success).toBe(false);
    expect(newsItemSchema.safeParse({ ...validItem, bullets: ["a", "b", "c", "d"] }).success).toBe(false);
  });

  it("본문이 비어 있으면 거부한다", () => {
    expect(newsItemSchema.safeParse({ ...validItem, body: [] }).success).toBe(false);
  });

  it("id 범위(1~99, 정수)를 벗어나면 거부한다", () => {
    expect(newsItemSchema.safeParse({ ...validItem, id: 0 }).success).toBe(false);
    expect(newsItemSchema.safeParse({ ...validItem, id: 100 }).success).toBe(false);
    expect(newsItemSchema.safeParse({ ...validItem, id: 1.5 }).success).toBe(false);
  });
});

describe("sourceUrl", () => {
  it("누락·비URL·http는 거부한다", () => {
    expect(newsItemSchema.safeParse({ ...validItem, sourceUrl: undefined }).success).toBe(false);
    expect(newsItemSchema.safeParse({ ...validItem, sourceUrl: "nope" }).success).toBe(false);
    expect(newsItemSchema.safeParse({ ...validItem, sourceUrl: "http://example.com/a" }).success).toBe(false);
  });
});

describe("newsWeekSchema", () => {
  it("period가 없거나 형식이 틀리면 거부한다", () => {
    expect(newsWeekSchema.safeParse({ ...validWeek, period: undefined }).success).toBe(false);
    expect(newsWeekSchema.safeParse({ ...validWeek, period: { start: "2026/11/28", end: "2026-12-04" } }).success).toBe(false);
    expect(newsWeekSchema.safeParse({ ...validWeek, period: { start: "2026-11-28" } }).success).toBe(false);
  });

  it("올바른 주차를 통과시킨다", () => {
    expect(newsWeekSchema.safeParse(validWeek).success).toBe(true);
  });

  it("잘못된 slug 형식은 거부한다", () => {
    for (const slug of ["2026-12", "2026-12-1", "2026-12-1W", "26-12-1w", "2026-12-10w"]) {
      expect(newsWeekSchema.safeParse({ ...validWeek, slug }).success).toBe(false);
    }
  });

  it("headlineItemIds는 1~3개여야 한다", () => {
    expect(newsWeekSchema.safeParse({ ...validWeek, headlineItemIds: [] }).success).toBe(false);
    expect(newsWeekSchema.safeParse({ ...validWeek, headlineItemIds: [1, 2, 3, 4] }).success).toBe(false);
  });

  it("readMinutes는 양의 정수여야 한다", () => {
    expect(newsWeekSchema.safeParse({ ...validWeek, readMinutes: 0 }).success).toBe(false);
  });

  it("items가 비어 있으면 거부한다", () => {
    expect(newsWeekSchema.safeParse({ ...validWeek, items: [] }).success).toBe(false);
  });
});
