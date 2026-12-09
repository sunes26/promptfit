import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

import { SiteChrome, isAdminPath } from "./SiteChrome";

afterEach(cleanup);

describe("isAdminPath", () => {
  it.each([
    ["/admin", true],
    ["/admin/reports", true],
    ["/administrator", false],
    ["/", false],
    ["/board/admin", false],
    [null, false],
  ])("%s -> %s", (path, expected) => {
    expect(isAdminPath(path)).toBe(expected);
  });
});

describe("SiteChrome", () => {
  it("일반 경로에서는 자식을 그대로 그린다", () => {
    pathname.value = "/courses";
    render(<SiteChrome><p>헤더</p></SiteChrome>);
    expect(screen.getByText("헤더")).toBeInTheDocument();
  });

  it("관리자 경로에서는 아무것도 그리지 않는다", () => {
    pathname.value = "/admin/inbox/contact";
    render(<SiteChrome><p>헤더</p></SiteChrome>);
    expect(screen.queryByText("헤더")).not.toBeInTheDocument();
  });
});
