import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

import { SiteChrome } from "./SiteChrome";

afterEach(cleanup);

describe("SiteChrome", () => {
  it("자식을 display:contents 틀(data-site-chrome) 안에 그린다", () => {
    pathname.value = "/courses";
    render(<SiteChrome><p>헤더</p></SiteChrome>);
    const wrapper = screen.getByText("헤더").parentElement;
    expect(wrapper).toHaveAttribute("data-site-chrome");
    expect(wrapper).toHaveClass("contents");
  });

  it("관리자 경로에서도 같은 HTML을 그린다(숨기는 일은 CSS 몫)", () => {
    pathname.value = "/admin/inbox/contact";
    render(<SiteChrome><p>헤더</p></SiteChrome>);
    expect(screen.getByText("헤더")).toBeInTheDocument();
  });

  // 회귀: 비로그인 /admin은 notFound()라 미리 그려 둔 404 HTML(다른 경로 기준)이 오고, 클라이언트는 /admin에서 깨어난다.
  // 경로로 그릴지 정하면 여기서 React #418(하이드레이션 불일치)이 났다.
  it("다른 경로로 그린 서버 HTML을 /admin에서 깨워도 하이드레이션 오류가 없다", async () => {
    pathname.value = "/_not-found";
    // 실제 루트 레이아웃처럼 틀 뒤에 본문이 이어진다(뿌리 바로 아래 남는 노드는 React가 조용히 지우므로 부모로 감싼다)
    const ui = (
      <div>
        <SiteChrome><header>사이트 헤더</header></SiteChrome>
        <main>본문</main>
      </div>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(ui);
    document.body.appendChild(container);

    pathname.value = "/admin";
    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, ui, { onRecoverableError });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(container.querySelector("header")).not.toBeNull();
    consoleError.mockRestore();
    container.remove();
  });
});

describe("관리자 화면에서 사이트 틀 숨기기", () => {
  it("globals.css가 data-admin-shell이 있을 때 data-site-chrome을 숨긴다", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toMatch(/body:has\(\[data-admin-shell\]\)\s*\[data-site-chrome\]\s*\{\s*display:\s*none;/);
  });

  it("AdminShell 바깥 틀에 data-admin-shell 표시가 있다", () => {
    const src = readFileSync(join(process.cwd(), "src/components/admin/AdminShell.tsx"), "utf8");
    expect(src).toContain("data-admin-shell");
  });
});
