import { describe, expect, it } from "vitest";
import {
  formatIssueNumber,
  formatPeriod,
  formatPublishedDate,
  formatPublishedDateWithWeekday,
  getAdjacentItems,
  getAllWeeks,
  getLatestWeek,
  getNewsItem,
  getWeek,
  NEWS_BASE_PATH,
  newsItemPath,
  newsWeekPath,
  parseNewsId,
} from "@/lib/news";
import { newsItemSchema, newsWeekSchema } from "@/lib/news/schema";

const SLUG = "2026-12-1w";

describe("news 데이터", () => {
  const week = getLatestWeek();

  it("스키마를 통과한다", () => {
    expect(newsWeekSchema.safeParse(week).success).toBe(true);
  });

  it("소식은 1건 이상이고 id는 1부터 연속이며 유일하다", () => {
    expect(week.items.length).toBeGreaterThanOrEqual(1);
    expect(week.items.map((item) => item.id)).toEqual(week.items.map((_, index) => index + 1));
  });

  it("description의 건수는 항목 수에서 만들어진다", () => {
    expect(week.description).toContain(`${week.items.length}가지`);
  });

  it("featuredItemId와 headlineItemIds가 실존한다", () => {
    const ids = new Set(week.items.map((item) => item.id));
    expect(ids.has(week.featuredItemId)).toBe(true);
    expect(week.headlineItemIds.length).toBeGreaterThanOrEqual(1);
    expect(week.headlineItemIds.length).toBeLessThanOrEqual(3);
    for (const id of week.headlineItemIds) expect(ids.has(id)).toBe(true);
  });

  it("모든 sourceUrl은 https이고 서로 겹치지 않는다", () => {
    const urls = week.items.map((item) => item.sourceUrl);
    for (const url of urls) expect(url.startsWith("https://")).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("video 미디어는 https url을 가진다", () => {
    for (const item of week.items) {
      if (item.media.type === "video") expect(item.media.url.startsWith("https://")).toBe(true);
    }
  });

  it("주차 메타가 slug·발행일·기간과 일관된다", () => {
    expect(week.slug).toBe(SLUG);
    expect(week.label).toContain(week.shortLabel);
    expect(week.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(week.period.start <= week.period.end).toBe(true);
    expect(week.period.end <= week.publishedAt).toBe(true);
    expect(week.readMinutes).toBeGreaterThan(0);
  });

  it("모든 소식은 불릿 3개와 본문 1문단 이상을 가진다", () => {
    for (const item of week.items) {
      expect(item.bullets).toHaveLength(3);
      expect(item.body.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("새 선택 필드(category·isNewTech·company·selectionReason)가 없어도 있어도 파싱된다", () => {
    const base = week.items[0];
    expect(newsItemSchema.safeParse(base).success).toBe(true);
    const extended = newsItemSchema.safeParse({
      ...base,
      category: "new-tech",
      isNewTech: true,
      company: "Google",
      selectionReason: "[신기술] 사유",
    });
    expect(extended.success).toBe(true);
    expect(newsItemSchema.safeParse({ ...base, category: "unknown" }).success).toBe(false);
  });

  it("deep freeze 되어 있다", () => {
    expect(Object.isFrozen(week)).toBe(true);
    expect(Object.isFrozen(week.items)).toBe(true);
    expect(Object.isFrozen(week.items[0])).toBe(true);
    expect(Object.isFrozen(week.items[0].media)).toBe(true);
    expect(Object.isFrozen(week.items[0].bullets)).toBe(true);
    expect(() => {
      (week.items as unknown as unknown[]).push({});
    }).toThrow();
  });
});

describe("조회 함수", () => {
  it("getAllWeeks / getLatestWeek", () => {
    expect(getAllWeeks().length).toBeGreaterThanOrEqual(1);
    expect(getLatestWeek()).toBe(getAllWeeks()[0]);
  });

  it("getWeek: 있는 slug와 없는 slug", () => {
    expect(getWeek(SLUG)?.slug).toBe(SLUG);
    expect(getWeek("2099-01-1w")).toBeUndefined();
    expect(getWeek("")).toBeUndefined();
  });

  it("getNewsItem: 있는 id/없는 id/없는 주차", () => {
    expect(getNewsItem(SLUG, 1)?.id).toBe(1);
    const lastId = getLatestWeek().items.length;
    expect(getNewsItem(SLUG, lastId)?.id).toBe(lastId);
    expect(getNewsItem(SLUG, lastId + 1)).toBeUndefined();
    expect(getNewsItem(SLUG, 0)).toBeUndefined();
    expect(getNewsItem("nope", 1)).toBeUndefined();
  });

  it("getAdjacentItems: 중간", () => {
    const week = getLatestWeek();
    const { prev, next } = getAdjacentItems(week, 5);
    expect(prev?.id).toBe(4);
    expect(next?.id).toBe(6);
  });

  it("getAdjacentItems: 양 끝 경계", () => {
    const week = getLatestWeek();
    const first = getAdjacentItems(week, 1);
    expect(first.prev).toBeUndefined();
    expect(first.next?.id).toBe(2);
    const lastId = week.items[week.items.length - 1].id;
    const last = getAdjacentItems(week, lastId);
    expect(last.prev?.id).toBe(lastId - 1);
    expect(last.next).toBeUndefined();
  });

  it("getAdjacentItems: 없는 id는 빈 객체", () => {
    expect(getAdjacentItems(getLatestWeek(), 99)).toEqual({});
  });
});

describe("경로/포맷터", () => {
  it("경로", () => {
    expect(NEWS_BASE_PATH).toBe("/news");
    expect(newsWeekPath(SLUG)).toBe("/news/2026-12-1w");
    expect(newsItemPath(SLUG, 1)).toBe("/news/2026-12-1w/1");
  });

  it("formatIssueNumber", () => {
    expect(formatIssueNumber(1)).toBe("01");
    expect(formatIssueNumber(9)).toBe("09");
    expect(formatIssueNumber(10)).toBe("10");
  });

  it("formatPeriod", () => {
    expect(formatPeriod({ start: "2026-11-28", end: "2026-12-04" })).toBe("2026.11.28 ~ 2026.12.04");
  });

  it("formatPublishedDate", () => {
    expect(formatPublishedDate("2026-12-07")).toBe("2026.12.07");
  });

  it("formatPublishedDateWithWeekday: 2026-12-07은 월요일", () => {
    expect(formatPublishedDateWithWeekday("2026-12-07")).toBe("2026.12.07 (월)");
    expect(formatPublishedDateWithWeekday("2026-12-13")).toBe("2026.12.13 (일)");
    expect(formatPublishedDateWithWeekday("2026-12-12")).toBe("2026.12.12 (토)");
  });

  it("요일은 실행 환경 타임존과 무관하다(UTC 기준)", () => {
    const original = process.env.TZ;
    try {
      for (const tz of ["Asia/Seoul", "America/Los_Angeles", "Pacific/Kiritimati"]) {
        process.env.TZ = tz;
        expect(formatPublishedDateWithWeekday("2026-12-07")).toBe("2026.12.07 (월)");
      }
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });

  it("잘못된 날짜는 에러를 던진다", () => {
    expect(() => formatPublishedDate("2026/12/07")).toThrow();
    expect(() => formatPublishedDateWithWeekday("2026-02-30")).toThrow();
    expect(() => formatPublishedDateWithWeekday("")).toThrow();
  });
});

describe("parseNewsId", () => {
  it("유효한 값", () => {
    expect(parseNewsId("1")).toBe(1);
    expect(parseNewsId("9")).toBe(9);
    expect(parseNewsId("99")).toBe(99);
    expect(parseNewsId("07")).toBe(7);
  });

  it("무효한 값", () => {
    for (const raw of ["abc", "0", "00", "100", "-1", "1.5", "", " 1", "1 ", "1e1", "٣"]) {
      expect(parseNewsId(raw)).toBeUndefined();
    }
  });
});
