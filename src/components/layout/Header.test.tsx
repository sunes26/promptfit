import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// 보관함 동기화는 토스트·서버 액션이 필요해 여기서는 빈 컴포넌트로 바꾼다(VaultSync.test.tsx에서 따로 확인).
vi.mock("@/components/vault/VaultSync", () => ({ VaultSync: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ prefetch, children, ...rest }: { prefetch?: unknown; children: React.ReactNode } & Record<string, unknown>) => (
    <a data-prefetch={String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));

import { Header } from "./Header";

afterEach(cleanup);

describe("Header", () => {
  it("검색 링크 둘(큰 화면·모바일)은 뜻을 보일 때까지 미리 받지 않는다", () => {
    const { container } = render(<Header />);
    const links = [...container.querySelectorAll<HTMLAnchorElement>('a[href="/search"]')];
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toHaveAttribute("data-prefetch", "false");
  });

  it("큰 화면 검색 링크 글은 검색 범위를 모두 알린다", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "강의·가이드·템플릿·스킬·MCP 검색" })).toHaveAttribute("href", "/search");
  });

  it("로고 링크의 접근 가능한 이름은 보이는 글(프롬핏)로 시작한다(WCAG 2.5.3)", () => {
    render(<Header />);
    const logo = screen.getAllByRole("link").find((a) => a.getAttribute("href") === "/" && /프롬핏/.test(a.textContent ?? ""));
    expect(logo).toBeDefined();
    expect(logo).not.toHaveAttribute("aria-label");
    expect(logo!.textContent?.trim().startsWith("프롬핏")).toBe(true);
    expect(screen.getByRole("link", { name: /^프롬핏/ })).toBe(logo);
  });

  it("데스크톱 메뉴 전환은 화면 폭(xl)이 아니라 머리줄 폭(rem 컨테이너 쿼리)으로 정한다", () => {
    const { container } = render(<Header />);
    const header = container.querySelector("header")!;
    expect(header.className).toContain("@container");
    const nav = screen.getByRole("navigation", { name: "주 메뉴" });
    expect(nav.className).toContain("@min-[78rem]:flex");
    expect(nav.className).not.toMatch(/(^|\s)xl:/);
    const mobileSearch = screen.getByRole("link", { name: "검색" });
    expect(mobileSearch.parentElement!.className).toContain("@min-[78rem]:hidden");
  });
});
