import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  getMcpCatalog,
  getMcpItem,
  getMcpItems,
  getSkillCatalog,
  getSkillItem,
  getSkillItems,
} from "@/lib/catalog";
import { formatDate, formatUpdated } from "@/lib/catalog/view";
import { SITE } from "@/lib/site";
import { CatalogItemPage, MCP_KIND, SKILL_KIND, catalogItemMetadata } from "./CatalogItemPage";

describe("CatalogItemPage", () => {
  it("puts the title in h1 and every section heading in h2", () => {
    render(<CatalogItemPage kind={SKILL_KIND} item={getSkillItem("humanizer")!} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // 설치 소제목은 h2 구역 바로 아래 h3이고, h4는 없다(제목 단계가 건너뛰지 않는다)
    expect(screen.queryAllByRole("heading", { level: 4 })).toHaveLength(0);
    const install = screen.getByRole("heading", { name: "설치하기", level: 2 }).nextElementSibling!;
    expect(install.querySelectorAll("h3").length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(
      install.querySelectorAll("h3").length,
    );
    for (const name of ["할 수 있는 일", "이렇게 써요", "설치한 뒤 처음 해 보기"]) {
      expect(screen.getByRole("heading", { name, level: 2 })).toBeInTheDocument();
    }
  });

  it.each([
    [SKILL_KIND, getSkillItem("humanizer")!, getSkillCatalog().lastVerified],
    [MCP_KIND, getMcpItem("context7")!, getMcpCatalog().lastVerified],
  ])("shows when it was last updated and checked (%s)", (kind, item, verified) => {
    const { container } = render(<CatalogItemPage kind={kind} item={item} />);
    const updated = item.details!.updated;
    const line = screen.getByText(/마지막 업데이트 .* 확인/);
    expect(line).toHaveTextContent(`마지막 업데이트 ${formatDate(updated)} · ${formatDate(verified)} 확인`);
    const times = line.querySelectorAll("time");
    expect(Array.from(times, (t) => t.getAttribute("datetime"))).toEqual([updated, verified]);
    const h1 = container.querySelector("h1")!;
    expect(h1.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the repo update date once: the meta row leaves it out", () => {
    const item = getSkillItem("humanizer")!;
    const { container } = render(<CatalogItemPage kind={SKILL_KIND} item={item} />);
    expect(container).not.toHaveTextContent(`${formatUpdated(item.details!.updated)} 업데이트`);
    expect(container.querySelectorAll(`time[datetime="${item.details!.updated}"]`)).toHaveLength(1);
    expect(container).toHaveTextContent(item.sourceLabel);
  });

  it("links back to the list", () => {
    render(<CatalogItemPage kind={MCP_KIND} item={getMcpItem("context7")!} />);
    expect(screen.getByRole("link", { name: "목록으로 돌아가기" })).toHaveAttribute("href", "/mcp");
  });

  it("describes the page as an article modified when the repo last changed", () => {
    const item = getSkillItem("humanizer")!;
    expect(catalogItemMetadata(SKILL_KIND, item).openGraph).toMatchObject({
      type: "article",
      siteName: SITE.name,
      url: `/skills/${item.slug}`,
      modifiedTime: item.details!.updated,
    });
  });

  it("leaves modifiedTime out without details and adds no image", () => {
    const og = catalogItemMetadata(SKILL_KIND, { ...getSkillItem("humanizer")!, details: null }).openGraph;
    expect(og).not.toHaveProperty("modifiedTime");
    expect(og).not.toHaveProperty("images");
  });

  it("leaves images to the colocated opengraph-image file and sets a large twitter card", () => {
    const meta = catalogItemMetadata(MCP_KIND, getMcpItem("context7")!);
    expect(meta.openGraph).not.toHaveProperty("images");
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    expect(meta.twitter).not.toHaveProperty("images");
  });
});

describe("catalogItemMetadata description", () => {
  const base = getSkillItem("humanizer")!;
  const withText = (description: string, forWho: string | null) => ({
    ...base,
    name: "이름",
    description,
    details: forWho === null ? null : { ...base.details!, forWho },
  });

  it("keeps a description of 60 characters or more as it is", () => {
    const long = "가".repeat(60);
    expect(catalogItemMetadata(SKILL_KIND, withText(long, "누구에게")).description).toBe(long);
  });

  it("composes name, description and forWho when the description is short", () => {
    const meta = catalogItemMetadata(SKILL_KIND, withText("짧은 설명이에요.", "글쓰는 분께 좋아요."));
    expect(meta.description).toBe("이름: 짧은 설명이에요. 글쓰는 분께 좋아요.");
  });

  it("falls back to the description when there is no forWho", () => {
    expect(catalogItemMetadata(SKILL_KIND, withText("짧은 설명이에요.", null)).description).toBe(
      "짧은 설명이에요.",
    );
  });

  it("caps at 150 characters and drops an audience that would be cut mid-sentence", () => {
    const forWho = Array.from({ length: 40 }, (_, i) => `단어${i}번`).join(" ");
    const text = catalogItemMetadata(SKILL_KIND, withText("짧아요.", forWho)).description as string;
    expect(text.length).toBeLessThanOrEqual(150);
    expect(text).toBe("이름: 짧아요.");
  });

  it("turns a forWho ending in 분 or a noun into a complete sentence", () => {
    expect(catalogItemMetadata(SKILL_KIND, withText("짧은 설명이에요.", "글쓰는 분")).description).toBe(
      "이름: 짧은 설명이에요. 글쓰는 분께 좋아요.",
    );
    expect(catalogItemMetadata(SKILL_KIND, withText("짧은 설명이에요.", "글쓰는 개발자")).description).toBe(
      "이름: 짧은 설명이에요. 대상: 글쓰는 개발자.",
    );
  });

  it("composes a usable description for every short item", () => {
    for (const [kind, items] of [
      [SKILL_KIND, getSkillItems()],
      [MCP_KIND, getMcpItems()],
    ] as const) {
      for (const item of items) {
        const text = catalogItemMetadata(kind, item).description as string;
        expect(text.length).toBeLessThanOrEqual(Math.max(150, item.description.length));
        if (item.description.length < 60) expect(text.length).toBeGreaterThan(item.description.length);
      }
    }
  });
});

describe("catalogItemMetadata title parentheses", () => {
  it("does not nest parentheses when the english name already has some", () => {
    for (const item of getSkillItems()) {
      const title = String(catalogItemMetadata(SKILL_KIND, item).title);
      expect(title, item.slug).not.toMatch(/\([^)]*\(/);
      if (item.subtitle.includes("(")) expect(title).toBe(item.name);
    }
  });

  it("keeps the english name in parentheses when it is clean", () => {
    const item = { ...getSkillItem("humanizer")!, subtitle: "Humanizer" };
    expect(catalogItemMetadata(SKILL_KIND, item).title).toBe(`${item.name} (Humanizer)`);
  });
});
