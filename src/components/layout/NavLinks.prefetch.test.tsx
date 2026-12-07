import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("next/link", () => ({
  default: ({ prefetch, children, ...rest }: { prefetch?: unknown; children: React.ReactNode } & Record<string, unknown>) => (
    <a data-prefetch={String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));

import { NavLinks } from "./NavLinks";

const ITEMS = [
  { href: "/courses", label: "학습 코스" },
  { href: "/mcp", label: "MCP" },
  { href: "/skills", label: "스킬" },
] as const;

describe("NavLinks 미리 받기", () => {
  it("큰 화면인 /skills와 /mcp는 뜻을 보일 때까지 미리 받지 않는다", () => {
    render(<NavLinks items={ITEMS} />);
    expect(screen.getByRole("link", { name: "MCP" })).toHaveAttribute("data-prefetch", "false");
    expect(screen.getByRole("link", { name: "스킬" })).toHaveAttribute("data-prefetch", "false");
  });

  it("나머지 메뉴는 기본 미리 받기를 그대로 쓴다", () => {
    render(<NavLinks items={ITEMS} />);
    expect(screen.getByRole("link", { name: "학습 코스" })).toHaveAttribute("data-prefetch", "undefined");
  });
});
