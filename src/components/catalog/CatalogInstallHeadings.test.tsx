import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { getSkillItem } from "@/lib/catalog";
import type { CatalogSupport } from "@/lib/catalog/view";
import { CatalogInstall } from "./CatalogInstall";
import { ConnectorSteps } from "./ConnectorSupport";

const support: CatalogSupport[] = [
  { tool: "claude", status: "free", label: "가능", app: null, note: null },
  { tool: "gemini", status: "free", label: "가능", app: null, note: null },
];

describe("install sub-headings follow the section level", () => {
  it.each([
    [2, "H3"],
    [3, "H4"],
  ] as const)("CatalogInstall under an h%i section uses %s", (level, tag) => {
    const item = { ...getSkillItem("humanizer")!, facets: { platform: ["claude-code", "claude-app", "other"] } };
    render(<CatalogInstall item={item} headingLevel={level} />);
    const headings = screen.getAllByRole("heading");
    expect(headings.map((h) => h.textContent)).toEqual(["Claude Code", "Claude 앱", "다른 AI"]);
    for (const h of headings) expect(h.tagName).toBe(tag);
  });

  it.each([
    [2, "H3"],
    [3, "H4"],
  ] as const)("ConnectorSteps under an h%i section uses %s", (level, tag) => {
    render(<ConnectorSteps name="Gmail" support={support} headingLevel={level} />);
    const headings = screen.getAllByRole("heading");
    expect(headings.map((h) => h.textContent)).toEqual(["Claude", "Gemini"]);
    for (const h of headings) expect(h.tagName).toBe(tag);
  });

  it("defaults to the drawer level (h4)", () => {
    render(<ConnectorSteps name="Gmail" support={support} />);
    expect(screen.getByRole("heading", { name: "Claude" }).tagName).toBe("H4");
  });
});
