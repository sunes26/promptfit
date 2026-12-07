import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  articleJsonLd,
  courseJsonLd,
  itemListJsonLd,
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

describe("courseJsonLd", () => {
  const input = {
    title: "코스",
    description: "d",
    path: "/courses/beginner",
    level: "초급",
    lessonCount: 3,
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
