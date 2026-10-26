import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Breadcrumb } from "./Breadcrumb";

const items = [
  { label: "홈", href: "/" },
  { label: "강의", href: "/learn" },
  { label: "초급 1강" },
];

afterEach(cleanup);

describe("Breadcrumb", () => {
  it("마지막 항목에 aria-current를 붙인다", () => {
    render(<Breadcrumb items={items} />);
    expect(screen.getByRole("navigation", { name: "경로" })).toBeInTheDocument();
    expect(screen.getByText("초급 1강")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("강의")).not.toHaveAttribute("aria-current");
  });

  it("baseUrl이 있으면 BreadcrumbList JSON-LD를 출력하고 <를 이스케이프한다", () => {
    const { container } = render(
      <Breadcrumb items={[...items.slice(0, 2), { label: "a<b" }]} baseUrl="https://example.com/" />,
    );
    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script).not.toBeNull();
    const raw = script?.innerHTML ?? "";
    expect(raw).not.toContain("<");
    const data = JSON.parse(raw) as { "@type": string; itemListElement: { position: number; item?: string }[] };
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement[1]).toMatchObject({ position: 2, item: "https://example.com/learn" });
  });

  it("baseUrl이 없으면 JSON-LD를 출력하지 않는다", () => {
    const { container } = render(<Breadcrumb items={items} />);
    expect(container.querySelector("script")).toBeNull();
  });
});
