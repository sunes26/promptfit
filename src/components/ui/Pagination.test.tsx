import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Pagination } from "./Pagination";

afterEach(cleanup);

describe("Pagination", () => {
  it("숫자 링크의 이름은 보이는 숫자 그대로이고, 현재 쪽은 aria-current로 알린다", () => {
    render(<Pagination page={2} totalPages={5} hrefFor={(p) => `/x?page=${p}`} />);
    const nav = screen.getByRole("navigation", { name: "페이지 이동" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "2" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "3" })).not.toHaveAttribute("aria-label");
    expect(screen.getByRole("link", { name: "이전 페이지" })).toBeInTheDocument();
  });
});
