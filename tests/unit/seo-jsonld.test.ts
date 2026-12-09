import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  articleJsonLd,
  courseJsonLd,
  isoDuration,
  itemListJsonLd,
  lessonLearningInput,
  websiteJsonLd,
} from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";

describe("websiteJsonLd", () => {
  it("has no SearchAction because /search is noindex and the sitelinks box is gone", () => {
    const data = websiteJsonLd() as Record<string, unknown>;
    expect(data).not.toHaveProperty("potentialAction");
    expect(JSON.stringify(data)).not.toContain("SearchAction");
    expect(data).toMatchObject({ "@type": "WebSite", url: SITE.url, name: SITE.name });
  });
});

describe("articleJsonLd", () => {
  const input = { title: "t", description: "d", path: "/guides/claude/x", dateModified: "2026-12-01" };

  it("adds the default share image and a publisher logo as absolute URLs", () => {
    expect(articleJsonLd(input)).toMatchObject({
      image: absoluteUrl("/opengraph-image"),
      publisher: {
        "@type": "Organization",
        logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") },
      },
    });
  });

  it("does not invent datePublished from the verified date", () => {
    const data = articleJsonLd(input);
    expect(data).toMatchObject({ dateModified: "2026-12-01" });
    expect(data).not.toHaveProperty("datePublished");
    expect((data as { author: object }).author).not.toHaveProperty("logo");
  });

  it("emits datePublished only when a real published date is passed", () => {
    const data = articleJsonLd({ ...input, datePublished: "2026-11-20" });
    expect(data).toMatchObject({ datePublished: "2026-11-20", dateModified: "2026-12-01" });
  });
});

describe("articleJsonLd basedOn", () => {
  const input = { title: "t", description: "d", path: "/news/w/1", dateModified: "2026-12-01" };

  it("adds isBasedOn with the source URL and publisher", () => {
    expect(articleJsonLd({ ...input, basedOn: { url: "https://example.com/a", publisher: "Example" } })).toMatchObject({
      isBasedOn: {
        "@type": "CreativeWork",
        url: "https://example.com/a",
        publisher: { "@type": "Organization", name: "Example" },
      },
    });
  });

  it("omits publisher when unknown and omits isBasedOn when not given", () => {
    const withUrl = articleJsonLd({ ...input, basedOn: { url: "https://example.com/a" } }) as { isBasedOn: object };
    expect(withUrl.isBasedOn).not.toHaveProperty("publisher");
    expect(articleJsonLd(input)).not.toHaveProperty("isBasedOn");
  });
});

describe("courseJsonLd", () => {
  const input = {
    title: "코스",
    description: "d",
    path: "/courses/beginner",
    level: "초급",
    coreMinutes: 30,
    outcomes: ["a"],
    dateModified: "2026-12-02",
  };

  it("drops numberOfCredits and states when the course was last verified", () => {
    const data = courseJsonLd(input);
    expect(data).not.toHaveProperty("numberOfCredits");
    expect(data).toMatchObject({
      dateModified: "2026-12-02",
      hasCourseInstance: { courseWorkload: "PT30M" },
    });
  });

  it("leaves dateModified out when no lesson date is known", () => {
    expect(courseJsonLd({ ...input, dateModified: undefined })).not.toHaveProperty("dateModified");
  });

  it("derives the workload from the summed lesson minutes, not from a lesson count", () => {
    expect(courseJsonLd({ ...input, coreMinutes: 251 })).toMatchObject({
      hasCourseInstance: { courseWorkload: "PT4H11M" },
    });
  });

  it("omits the workload when there are no minutes to add up", () => {
    const data = courseJsonLd({ ...input, coreMinutes: 0 }) as { hasCourseInstance: object };
    expect(data.hasCourseInstance).not.toHaveProperty("courseWorkload");
  });

  it("lists lessons as LearningResource parts with minutes, card and optional markers", () => {
    const data = courseJsonLd({
      ...input,
      parts: [
        { name: "준비 카드", path: "/courses/beginner/card", minutes: 5, isCard: true, track: "core" },
        { name: "본강", path: "/courses/beginner/main", minutes: 20, isCard: false, track: "core" },
        { name: "더 해 보기", path: "/courses/beginner/more", minutes: 90, isCard: false, track: "optional" },
      ],
    }) as { hasPart: Record<string, unknown>[] };
    expect(data.hasPart.map((p) => [p["@type"], p.timeRequired, p.learningResourceType])).toEqual([
      ["LearningResource", "PT5M", "카드"],
      ["LearningResource", "PT20M", "강의"],
      ["LearningResource", "PT1H30M", "선택 모듈"],
    ]);
    expect(data.hasPart[1].url).toBe(absoluteUrl("/courses/beginner/main"));
  });

  it("has no hasPart when no lessons are passed", () => {
    expect(courseJsonLd(input)).not.toHaveProperty("hasPart");
    expect(courseJsonLd({ ...input, parts: [] })).not.toHaveProperty("hasPart");
  });

  it("does not claim a paid offer even when a course has optional paid steps", () => {
    expect(courseJsonLd(input)).toMatchObject({
      isAccessibleForFree: true,
      offers: { price: 0, priceCurrency: "KRW", category: "Free" },
    });
  });
});

describe("isoDuration", () => {
  it("writes minutes, whole hours and mixed durations in ISO 8601", () => {
    expect(isoDuration(7)).toBe("PT7M");
    expect(isoDuration(60)).toBe("PT1H");
    expect(isoDuration(61)).toBe("PT1H1M");
    expect(isoDuration(0)).toBe("PT0M");
  });

  it("rounds to whole minutes and never goes negative", () => {
    expect(isoDuration(7.6)).toBe("PT8M");
    expect(isoDuration(-5)).toBe("PT0M");
  });
});

describe("lesson learning resource", () => {
  const base = { title: "t", description: "d", path: "/courses/beginner/x", dateModified: "2026-12-01" };

  it("keeps a plain Article for classic lessons", () => {
    expect(lessonLearningInput({ layout: "classic", minutes: 9, isCard: false, track: "core" })).toBeUndefined();
    const data = articleJsonLd(base);
    expect(data).toMatchObject({ "@type": "Article" });
    expect(data).not.toHaveProperty("timeRequired");
    expect(data).not.toHaveProperty("learningResourceType");
  });

  it("marks v2 lessons as Article + LearningResource with the displayed minutes", () => {
    const learning = lessonLearningInput({ layout: "v2", minutes: 18, isCard: false, track: "core" });
    expect(articleJsonLd({ ...base, learning })).toMatchObject({
      "@type": ["Article", "LearningResource"],
      timeRequired: "PT18M",
      learningResourceType: "강의",
    });
  });

  it("tells cards and optional modules apart", () => {
    const card = lessonLearningInput({ layout: "v2", minutes: 5, isCard: true, track: "core" });
    const optional = lessonLearningInput({ layout: "v2", minutes: 22, isCard: false, track: "optional" });
    expect(articleJsonLd({ ...base, learning: card })).toMatchObject({ timeRequired: "PT5M", learningResourceType: "카드" });
    expect(articleJsonLd({ ...base, learning: optional })).toMatchObject({
      timeRequired: "PT22M",
      learningResourceType: "선택 모듈",
    });
  });
});

describe("itemListJsonLd", () => {
  it("lists every item in order with absolute urls and 1-based positions", () => {
    const items = [
      { name: "첫째", path: "/skills/a" },
      { name: "둘째", path: "/skills/b" },
    ];
    const snapshot = structuredClone(items);
    expect(itemListJsonLd(items)).toEqual({
      "@context": "https://schema.org",
      "@type": "ItemList",
      numberOfItems: 2,
      itemListElement: [
        { "@type": "ListItem", position: 1, url: absoluteUrl("/skills/a"), name: "첫째" },
        { "@type": "ListItem", position: 2, url: absoluteUrl("/skills/b"), name: "둘째" },
      ],
    });
    expect(items).toEqual(snapshot);
  });
});
