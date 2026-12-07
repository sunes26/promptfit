import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ prefetch, children, ...rest }: { prefetch?: unknown; children: React.ReactNode } & Record<string, unknown>) => (
    <a data-prefetch={String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));

import { Footer } from "./Footer";

afterEach(cleanup);

describe("Footer 미리 받기", () => {
  it("검색 링크는 뜻을 보일 때까지 미리 받지 않는다", () => {
    render(<Footer />);
    expect(screen.getByRole("link", { name: "검색" })).toHaveAttribute("data-prefetch", "false");
  });

  it("나머지 링크는 기본 미리 받기를 그대로 쓴다", () => {
    render(<Footer />);
    expect(screen.getByRole("link", { name: "학습 코스" })).toHaveAttribute("data-prefetch", "undefined");
  });
});
