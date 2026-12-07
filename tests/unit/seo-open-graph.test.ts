import { describe, expect, it } from "vitest";
import { DEFAULT_OG_IMAGE, pageOpenGraph } from "@/lib/seo/open-graph";
import { SITE } from "@/lib/site";

describe("pageOpenGraph", () => {
  it("fills in the default image, site name and locale for a plain page", () => {
    const { openGraph, twitter } = pageOpenGraph({ path: "/prompts", title: "프롬프트", description: "설명" });
    expect(openGraph).toEqual({
      type: "website",
      url: "/prompts",
      title: "프롬프트",
      description: "설명",
      siteName: SITE.name,
      locale: SITE.locale,
      images: [DEFAULT_OG_IMAGE],
    });
    expect(twitter).toEqual({
      card: "summary_large_image",
      title: "프롬프트",
      description: "설명",
      images: [DEFAULT_OG_IMAGE],
    });
  });

  it("uses the 1200x630 root image with the site title as alt", () => {
    expect(DEFAULT_OG_IMAGE).toEqual({
      url: "/opengraph-image",
      width: 1200,
      height: 630,
      alt: SITE.title,
    });
  });

  it("adds modifiedTime only for articles that have one", () => {
    const article = pageOpenGraph({
      path: "/a",
      title: "t",
      description: "d",
      type: "article",
      modifiedTime: "2026-12-01",
    });
    expect(article.openGraph).toMatchObject({ type: "article", modifiedTime: "2026-12-01" });
    expect(pageOpenGraph({ path: "/a", title: "t", description: "d" }).openGraph).not.toHaveProperty(
      "modifiedTime",
    );
  });

  it("uses the given images for both og and twitter", () => {
    const image = { url: "/x.png", width: 10, height: 20, alt: "x" };
    const { openGraph, twitter } = pageOpenGraph({ path: "/a", title: "t", description: "d", images: [image] });
    expect(openGraph).toMatchObject({ images: [image] });
    expect(twitter).toMatchObject({ images: [image] });
  });

  it("leaves images out when null so a colocated opengraph-image file is used", () => {
    const { openGraph, twitter } = pageOpenGraph({ path: "/a", title: "t", description: "d", images: null });
    expect(openGraph).not.toHaveProperty("images");
    expect(twitter).not.toHaveProperty("images");
    expect(twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("does not share the default image object between calls", () => {
    const a = pageOpenGraph({ path: "/a", title: "t", description: "d" });
    const b = pageOpenGraph({ path: "/b", title: "t", description: "d" });
    expect(a.openGraph.images).not.toBe(b.openGraph.images);
  });
});
