import { describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";

vi.mock("server-only", () => ({}));

import NewsListPage from "@/app/news/page";
import NewsWeekPage from "@/app/news/[week]/page";
import NewsDetailPage from "@/app/news/[week]/[id]/page";
import { getLatestWeek, newsItemPath, newsWeekPath } from "@/lib/news";
import { absoluteUrl } from "@/lib/seo/jsonld";

type Node = ReactElement<{ data?: unknown; children?: unknown }> | null | undefined | false | string;

/** 요소 트리에서 JsonLd(props.data) 요소들의 data를 모은다. */
function collectJsonLd(node: unknown, out: object[] = []): object[] {
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) {
    node.forEach((n) => collectJsonLd(n, out));
    return out;
  }
  const el = node as Exclude<Node, string | null | undefined | false>;
  const props = el.props;
  if (props && "data" in props && props.data && typeof props.data === "object") {
    out.push(...(Array.isArray(props.data) ? (props.data as object[]) : [props.data as object]));
  }
  if (props?.children) collectJsonLd(props.children, out);
  return out;
}

const latest = getLatestWeek();
const item = latest.items[0];
const types = (list: object[]): unknown[] => list.map((d) => (d as { "@type": unknown })["@type"]);

describe("news JSON-LD", () => {
  it("list page has a BreadcrumbList (home > news)", () => {
    const data = collectJsonLd(NewsListPage());
    expect(types(data)).toEqual(["BreadcrumbList"]);
    const crumbs = (data[0] as { itemListElement: { name: string; item: string }[] }).itemListElement;
    expect(crumbs.map((c) => c.item)).toEqual([absoluteUrl("/"), absoluteUrl("/news")]);
  });

  it("week page has BreadcrumbList and an ItemList of its articles", async () => {
    const data = collectJsonLd(await NewsWeekPage({ params: Promise.resolve({ week: latest.slug }) }));
    expect(types(data)).toEqual(["BreadcrumbList", "ItemList"]);
    const list = data[1] as { numberOfItems: number; itemListElement: { url: string }[] };
    expect(list.numberOfItems).toBe(latest.items.length);
    expect(list.itemListElement[0].url).toBe(absoluteUrl(newsItemPath(latest.slug, item.id)));
    const crumbs = (data[0] as { itemListElement: { item: string }[] }).itemListElement;
    expect(crumbs.at(-1)?.item).toBe(absoluteUrl(newsWeekPath(latest.slug)));
  });

  it("detail page has Article with the source plus a BreadcrumbList", async () => {
    const data = collectJsonLd(
      await NewsDetailPage({ params: Promise.resolve({ week: latest.slug, id: String(item.id) }) }),
    );
    expect(types(data)).toEqual(["Article", "BreadcrumbList"]);
    expect(data[0]).toMatchObject({
      isBasedOn: { "@type": "CreativeWork", url: item.sourceUrl, publisher: { name: item.source } },
    });
    const crumbs = (data[1] as { itemListElement: { item: string }[] }).itemListElement;
    expect(crumbs.at(-1)?.item).toBe(absoluteUrl(newsItemPath(latest.slug, item.id)));
  });
});
