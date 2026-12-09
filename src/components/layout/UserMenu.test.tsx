import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { UserMenu } from "./UserMenu";

afterEach(cleanup);

describe("UserMenu Esc", () => {
  it("메뉴 안에 초점이 있을 때 Esc로 닫으면 열기 버튼으로 초점이 돌아온다", () => {
    render(<UserMenu nickname="민수" onLogout={() => {}} />);
    const trigger = screen.getByRole("button", { name: /민수/ });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    const logout = screen.getByRole("button", { name: "로그아웃" });
    logout.focus();
    expect(logout).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("열기 버튼 밖(바깥 요소)에 초점이 있으면 초점을 빼앗지 않는다", () => {
    render(
      <>
        <button type="button">바깥</button>
        <UserMenu nickname="민수" />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: /민수/ }));
    const outside = screen.getByRole("button", { name: "바깥" });
    outside.focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(outside).toHaveFocus();
  });
});

describe("UserMenu 항목", () => {
  it("운영자가 아니면 관리자 페이지 링크가 DOM에 없다", () => {
    render(<UserMenu nickname="민수" onLogout={() => {}} />);
    expect(screen.queryByRole("link", { name: "관리자 페이지", hidden: true })).toBeNull();
  });

  it("운영자면 설정과 로그아웃 사이에 /admin 링크가 있다", () => {
    render(<UserMenu nickname="민수" isStaff onLogout={() => {}} />);
    const items = screen.getAllByRole("listitem", { hidden: true }).map((li) => li.textContent);
    expect(items).toEqual(["내 학습 기록", "내 활동", "설정", "관리자 페이지", "로그아웃"]);
    expect(screen.getByRole("link", { name: "관리자 페이지", hidden: true })).toHaveAttribute("href", "/admin");
  });

  it("로그아웃 행도 다른 행과 같은 좌우 여백(px-3)을 쓴다", () => {
    render(<UserMenu nickname="민수" onLogout={() => {}} />);
    const logout = screen.getByRole("button", { name: "로그아웃", hidden: true });
    expect(logout.className).toContain("px-3");
    expect(logout.className).not.toContain("px-4");
  });
});
