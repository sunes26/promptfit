import { describe, expect, it } from "vitest";
import { getMcpItem, getSkillItem } from "@/lib/catalog";
import { softwareSourceCodeJsonLd } from "@/lib/catalog/jsonld";
import type { CatalogCardData } from "@/lib/catalog/view";
import { ORGANIZATION_ID } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";

const PATH = "/skills/humanizer";
const PAGE_URL = `${SITE.url}${PATH}`;

function jsonLdOf(item: CatalogCardData): object {
  return softwareSourceCodeJsonLd(item, PATH);
}

function humanizer(overrides: Partial<CatalogCardData> = {}): CatalogCardData {
  return { ...getSkillItem("humanizer")!, ...overrides };
}

describe("softwareSourceCodeJsonLd", () => {
  it("sets url and mainEntityOfPage to the canonical item page", () => {
    expect(jsonLdOf(humanizer())).toMatchObject({ url: PAGE_URL, mainEntityOfPage: PAGE_URL });
  });

  it("describes the repository with a standard license, author, publisher and dates", () => {
    const item = humanizer({ license: "MIT" });
    expect(item.details).not.toBeNull();
    expect(jsonLdOf(item)).toEqual({
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: item.name,
      url: PAGE_URL,
      mainEntityOfPage: PAGE_URL,
      description: item.description,
      codeRepository: item.href,
      license: "MIT",
      dateModified: item.details!.updated,
      author: { "@type": "Organization", name: "blader", url: "https://github.com/blader" },
      publisher: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE.name, alternateName: SITE.nameEn, url: SITE.url },
      isAccessibleForFree: true,
      inLanguage: "ko",
    });
  });

  it("takes the author from the repository owner for MCP items too", () => {
    const item = getMcpItem("context7")!;
    const owner = /github\.com\/([^/]+)\//.exec(item.href)![1];
    expect(jsonLdOf(item)).toMatchObject({
      author: { name: owner, url: `https://github.com/${owner}` },
    });
  });

  it("normalises a spaced version to an SPDX-like id", () => {
    expect(jsonLdOf(humanizer({ license: "Apache 2.0" }))).toMatchObject({
      license: "Apache-2.0",
    });
    expect(jsonLdOf(humanizer({ license: "CC-BY-4.0" }))).toMatchObject({
      license: "CC-BY-4.0",
    });
    expect(jsonLdOf(humanizer({ license: "GPL-3.0+" }))).toMatchObject({
      license: "GPL-3.0+",
    });
  });

  it("leaves the license out for anything that is not a clean id", () => {
    for (const license of [
      null,
      "없음",
      "미확인",
      "기타(맞춤)",
      "Apache 2.0(스킬마다 다름)",
      "MIT(README 기준)",
      "Apache-2.0·MIT(기여분마다 다름)",
      "AGPL-3.0·MIT(폴더마다 다름)",
      "",
    ]) {
      expect(jsonLdOf(humanizer({ license }))).not.toHaveProperty("license");
    }
  });

  it("leaves out dateModified without details and author without a GitHub owner", () => {
    const ld = jsonLdOf(humanizer({ details: null, href: "/guides/basics/connectors" }));
    expect(ld).not.toHaveProperty("dateModified");
    expect(ld).not.toHaveProperty("author");
    expect(ld).toMatchObject({ isAccessibleForFree: true, inLanguage: "ko" });
  });

  it("does not mutate the item", () => {
    const item = humanizer({ license: "Apache 2.0" });
    const copy = structuredClone(item);
    jsonLdOf(item);
    expect(item).toEqual(copy);
  });
});
