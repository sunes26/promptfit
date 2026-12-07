import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  BeforeBox,
  CanList,
  FirstTry,
  LicenseNotice,
  SimilarList,
  StaleNotice,
  StepList,
} from "./CatalogDetailSections";

const items = [
  {
    slug: "prompt-master",
    name: "프롬프트 대신 쓰기",
    subtitle: "prompt-master",
    description: "프롬프트를 써 줘요.",
  },
];

describe("SimilarList", () => {
  it("renders links to item pages when hrefOf is given", () => {
    render(<SimilarList kindLabel="스킬" items={items} hrefOf={(slug) => `/skills/${slug}`} />);
    expect(screen.getByRole("link", { name: /프롬프트 대신 쓰기/ })).toHaveAttribute(
      "href",
      "/skills/prompt-master",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders buttons that call onSelect otherwise", () => {
    const onSelect = vi.fn();
    render(<SimilarList kindLabel="스킬" items={items} onSelect={onSelect} />);
    screen.getByRole("button", { name: /프롬프트 대신 쓰기/ }).click();
    expect(onSelect).toHaveBeenCalledWith("prompt-master");
  });

  it("renders nothing without items", () => {
    const { container } = render(<SimilarList kindLabel="스킬" items={[]} onSelect={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("headingLevel", () => {
  const details = {
    forWho: "누구",
    can: ["a"],
    steps: ["s"],
    result: "r",
    before: ["b"],
    firstPrompt: "p",
    firstHint: "h",
    check: null,
    updated: "2026-09-28",
  };

  it.each([2, 3] as const)("renders every section heading as h%i", (level) => {
    render(
      <>
        <CanList items={["a"]} headingLevel={level} />
        <StepList steps={["s"]} result="r" headingLevel={level} />
        <BeforeBox items={["b"]} headingLevel={level} />
        <LicenseNotice kind="none" headingLevel={level} />
        <StaleNotice months={13} updated="2025-10-17" headingLevel={level} />
        <FirstTry details={details} headingLevel={level} />
        <SimilarList kindLabel="스킬" items={items} onSelect={vi.fn()} headingLevel={level} />
      </>,
    );
    const headings = screen.getAllByRole("heading");
    expect(headings).toHaveLength(7);
    for (const h of headings) expect(h.tagName).toBe(`H${level}`);
  });

  it("defaults to h3", () => {
    render(<CanList items={["a"]} />);
    expect(screen.getByRole("heading", { name: "할 수 있는 일" }).tagName).toBe("H3");
  });
});
