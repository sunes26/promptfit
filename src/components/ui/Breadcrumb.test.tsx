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

  it("JSON-LD를 출력하지 않는다", () => {
    const { container } = render(<Breadcrumb items={items} />);
    expect(container.querySelector("script")).toBeNull();
  });
});
