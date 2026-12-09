import { describe, expect, it } from "vitest";
import { checkWeekPublishReadiness, type PublishWarning } from "@/lib/news/publish-check";
import type { NewsItem, NewsWeek } from "@/lib/news/schema";

function makeItem(id: number, extra: Partial<NewsItem> = {}): NewsItem {
  return {
    id,
    media: { type: "image", src: "/images/news/2026-12-1w/a.png", alt: "대체 텍스트", width: 800, height: 450, credit: "출처", creditUrl: "https://example.com/a" },
    readTime: "1분 컷",
    source: "출처",
    sourceUrl: `https://example.com/${id}`,
    title: `제목 ${id}`,
    subtitle: "부제",
    bullets: ["하나", "둘", "셋"],
    body: ["본문"],
    ...extra,
  };
}

function makeWeek(items: readonly NewsItem[], headlineItemIds: number[] = [1]): NewsWeek {
  return {
    slug: "2026-12-1w",
    label: "2026년 12월 1주차",
    shortLabel: "12월 1주차",
    publishedAt: "2026-12-07",
    period: { start: "2026-11-28", end: "2026-12-04" },
    title: "제목",
    description: "설명",
    readMinutes: 10,
    featuredItemId: 1,
    headlineItemIds,
    items: [...items],
  };
}

const codes = (ws: readonly PublishWarning[], level: PublishWarning["level"] = "warning") =>
  ws.filter((w) => w.level === level).map((w) => w.code);

/** 모든 기준을 통과하는 12건 주차 */
function fullItems(): NewsItem[] {
  const spec: Array<[NonNullable<NewsItem["category"]>, string, boolean]> = [
    ["new-tech", "A", true],
    ["new-tech", "B", true],
    ["product", "C", true],
    ["tool", "D", false],
    ["industry", "E", false],
    ["society", "F", false],
    ["tip", "G", false],
    ["case", "H", false],
    ["product", "A", false],
    ["tool", "B", false],
    ["case", "I", false],
    ["tip", "J", false],
  ];
  return spec.map(([category, company, isNewTech], i) =>
    makeItem(i + 1, { category, company, isNewTech, selectionReason: "사유" }),
  );
}

describe("checkWeekPublishReadiness: 건수", () => {
  it("10건 미만이면 경고한다", () => {
    const week = makeWeek([makeItem(1), makeItem(2)]);
    expect(codes(checkWeekPublishReadiness(week))).toContain("too-few-items");
  });

  it("10건 이상이면 건수 경고가 없다", () => {
    const items = Array.from({ length: 10 }, (_, i) => makeItem(i + 1, { selectionReason: "사유" }));
    expect(codes(checkWeekPublishReadiness(makeWeek(items)))).not.toContain("too-few-items");
  });

  it("입력을 변경하지 않는다", () => {
    const week = makeWeek(fullItems());
    const snapshot = JSON.stringify(week);
    checkWeekPublishReadiness(week);
    expect(JSON.stringify(week)).toBe(snapshot);
  });
});

describe("checkWeekPublishReadiness: 선정 사유", () => {
  it("선정 사유가 없거나 공백인 항목을 id와 함께 알린다", () => {
    const items = [
      makeItem(1, { selectionReason: "사유" }),
      makeItem(2),
      makeItem(3, { selectionReason: "  " }),
    ];
    const warning = checkWeekPublishReadiness(makeWeek(items)).find(
      (w) => w.code === "missing-selection-reason",
    );
    expect(warning?.itemIds).toEqual([2, 3]);
  });

  it("모두 있으면 경고가 없다", () => {
    expect(codes(checkWeekPublishReadiness(makeWeek(fullItems())))).not.toContain("missing-selection-reason");
  });
});

describe("checkWeekPublishReadiness: 모든 기준을 채운 주차", () => {
  it("경고도 정보 없음도 없다", () => {
    expect(checkWeekPublishReadiness(makeWeek(fullItems(), [1, 3, 5]))).toEqual([]);
  });
});

describe("checkWeekPublishReadiness: 카테고리 편성", () => {
  it("카테고리가 없으면 거짓 경고 대신 정보 없음으로 건너뛴다", () => {
    const items = Array.from({ length: 10 }, (_, i) => makeItem(i + 1, { selectionReason: "사유" }));
    const result = checkWeekPublishReadiness(makeWeek(items));
    expect(codes(result)).toEqual([]);
    expect(codes(result, "no-data")).toContain("category-no-data");
  });

  it("일부 항목만 카테고리가 있으면 건너뛴다", () => {
    const items = fullItems().map((item, i) => (i === 0 ? { ...item, category: undefined } : item));
    const result = checkWeekPublishReadiness(makeWeek(items, [1, 3, 5]));
    expect(codes(result, "no-data")).toContain("category-no-data");
    expect(codes(result)).not.toContain("tool-product-short");
  });

  it("제품+도구 2건 미만이면 경고한다", () => {
    const items = fullItems().map((item) =>
      item.category === "product" || item.category === "tool" ? { ...item, category: "case" as const } : item,
    );
    expect(codes(checkWeekPublishReadiness(makeWeek(items, [1, 3, 5])))).toContain("product-tool-short");
  });

  it("팁이 없으면 경고한다", () => {
    const items = fullItems().map((item) =>
      item.category === "tip" ? { ...item, category: "case" as const } : item,
    );
    expect(codes(checkWeekPublishReadiness(makeWeek(items, [1, 3, 5])))).toContain("tip-short");
  });

  it("사회·산업이 없으면 경고한다", () => {
    const items = fullItems().map((item) =>
      item.category === "society" || item.category === "industry"
        ? { ...item, category: "case" as const }
        : item,
    );
    expect(codes(checkWeekPublishReadiness(makeWeek(items, [1, 3, 5])))).toContain("society-industry-short");
  });
});

describe("checkWeekPublishReadiness: 신기술", () => {
  it("신기술이 3건 미만이면 경고한다", () => {
    const items = fullItems().map((item) => ({
      ...item,
      isNewTech: false,
      category: item.category === "new-tech" ? ("product" as const) : item.category,
    }));
    expect(codes(checkWeekPublishReadiness(makeWeek(items, [1, 3, 5])))).toContain("new-tech-short");
  });

  it("isNewTech 정보가 없으면 건너뛴다", () => {
    const items = fullItems().map((item) => ({ ...item, isNewTech: undefined }));
    const result = checkWeekPublishReadiness(makeWeek(items, [1, 3, 5]));
    expect(codes(result)).not.toContain("new-tech-short");
    expect(codes(result, "no-data")).toContain("new-tech-no-data");
  });
});

describe("checkWeekPublishReadiness: 회사", () => {
  it("한 회사가 ⌊N×0.3⌋건을 넘으면 경고한다", () => {
    // N=12 → 한도 3, 회사 A 4건
    const items = fullItems().map((item, i) =>
      i < 4
        ? {
            ...item,
            company: "A",
            category: ["new-tech", "product", "tool", "case"][i] as NewsItem["category"],
          }
        : item,
    );
    const warning = checkWeekPublishReadiness(makeWeek(items, [1, 5, 6])).find(
      (w) => w.code === "company-over-limit",
    );
    // 항목 9도 회사 A
    expect(warning?.itemIds).toEqual([1, 2, 3, 4, 9]);
  });

  it("한도 이하는 경고가 없다", () => {
    expect(codes(checkWeekPublishReadiness(makeWeek(fullItems(), [1, 3, 5])))).not.toContain(
      "company-over-limit",
    );
  });

  it("회사 이름은 대소문자·공백을 무시하고 센다", () => {
    const items = fullItems().map((item, i) =>
      i < 4
        ? {
            ...item,
            company: i % 2 ? " openai " : "OpenAI",
            category: ["new-tech", "product", "tool", "case"][i] as NewsItem["category"],
          }
        : item,
    );
    expect(codes(checkWeekPublishReadiness(makeWeek(items, [1, 5, 6])))).toContain("company-over-limit");
  });

  it("서로 다른 회사가 5곳 미만이면 경고한다", () => {
    const items = fullItems().map((item, i) => ({ ...item, company: ["A", "B", "C"][i % 3] }));
    // 한도(3)는 넘으므로 별도 코드만 확인
    expect(codes(checkWeekPublishReadiness(makeWeek(items, [1, 2, 3])))).toContain("company-diversity-short");
  });

  it("같은 회사 소식이 같은 카테고리면 경고한다", () => {
    const items = fullItems().map((item, i) => (i === 8 ? { ...item, category: "new-tech" as const } : item));
    // 항목 1(A·new-tech)과 항목 9(A·new-tech)
    const warning = checkWeekPublishReadiness(makeWeek(items, [1, 3, 5])).find(
      (w) => w.code === "company-same-category",
    );
    expect(warning?.itemIds).toEqual([1, 9]);
  });

  it("company가 없으면 건너뛴다", () => {
    const items = fullItems().map((item) => ({ ...item, company: undefined }));
    const result = checkWeekPublishReadiness(makeWeek(items, [1, 3, 5]));
    expect(codes(result)).toEqual([]);
    expect(codes(result, "no-data")).toContain("company-no-data");
  });
});

describe("checkWeekPublishReadiness: 헤드라인", () => {
  it("헤드라인 3건의 회사가 겹치면 경고한다", () => {
    // 항목 1과 9는 모두 회사 A
    expect(codes(checkWeekPublishReadiness(makeWeek(fullItems(), [1, 9, 3])))).toContain(
      "headline-company-duplicate",
    );
  });

  it("헤드라인에 신기술이 하나도 없으면 경고한다", () => {
    // 항목 4(tool), 5(industry), 6(society)은 신기술이 아니다
    expect(codes(checkWeekPublishReadiness(makeWeek(fullItems(), [4, 5, 6])))).toContain(
      "headline-no-new-tech",
    );
  });

  it("헤드라인 회사 정보가 없으면 그 검사만 건너뛴다", () => {
    const items = fullItems().map((item) => (item.id === 1 ? { ...item, company: undefined } : item));
    const result = checkWeekPublishReadiness(makeWeek(items, [1, 3, 5]));
    expect(codes(result, "no-data")).toContain("headline-company-no-data");
  });
});

describe("checkWeekPublishReadiness: 원문 이미지", () => {
  const image = { type: "image" as const, src: "/images/news/2026-12-1w/a.png", alt: "대체 텍스트", width: 800, height: 450, credit: "출처", creditUrl: "https://example.com/a" };

  it("image·video가 아닌 media(텍스트 카드·그래프·도식)는 non-image-media 경고로 id를 알린다", () => {
    const items = [
      makeItem(1, { media: image }),
      makeItem(2, { media: { type: "video", caption: "c", url: "https://example.com/v" } }),
      makeItem(3, { media: { type: "text", label: "l", note: "n" } }),
      makeItem(4, { media: { type: "neural-graph", label: "l", badge: "b" } }),
      makeItem(5, { media: { type: "benchmark-chart", label: "l", badge: "b" } }),
      makeItem(6, { media: { type: "mcp-diagram", label: "l", badge: "b" } }),
    ];
    const w = checkWeekPublishReadiness(makeWeek(items)).find((x) => x.code === "non-image-media");
    expect(w?.level).toBe("warning");
    expect(w?.itemIds).toEqual([3, 4, 5, 6]);
    expect(w?.message).toContain("원문 이미지가 없는 항목");
  });

  it("모두 image 또는 video면 경고가 없다", () => {
    const items = fullItems().map((item) => ({ ...item, media: image }));
    expect(codes(checkWeekPublishReadiness(makeWeek(items, [1, 3, 5])))).not.toContain("non-image-media");
  });

  it("입력을 바꾸지 않는다", () => {
    const week = makeWeek([makeItem(1)]);
    const snapshot = JSON.stringify(week);
    checkWeekPublishReadiness(week);
    expect(JSON.stringify(week)).toBe(snapshot);
  });
});
