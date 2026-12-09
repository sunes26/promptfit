import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/admin" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));
vi.mock("next/link", () => ({
  default: ({ children, ...rest }: { children: React.ReactNode } & Record<string, unknown>) => <a {...rest}>{children}</a>,
}));

import { AdminTopBar, breadcrumbLabel } from "./AdminTopBar";

afterEach(cleanup);

describe("breadcrumbLabel", () => {
  it.each([
    ["/admin", "대시보드"],
    ["/admin/reports", "신고 처리함"],
    ["/admin/board", "게시판 관리"],
    ["/admin/inbox/error-reports", "오류 제보"],
    ["/admin/inbox/course-requests", "강의 요청"],
    ["/admin/inbox/contact", "문의"],
    ["/admin/unknown", "관리자"],
  ])("%s -> %s", (path, label) => {
    expect(breadcrumbLabel(path)).toBe(label);
  });
});

describe("AdminTopBar", () => {
  it("브레드크럼·사이트 보기·아바타 첫 글자를 보인다", () => {
    pathname.value = "/admin/reports";
    render(<AdminTopBar nickname="물바다" />);
    expect(screen.getByText("관리자 / 신고 처리함")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /사이트 보기/ })).toHaveAttribute("href", "/");
    expect(screen.getByText("물")).toBeInTheDocument();
  });
});
