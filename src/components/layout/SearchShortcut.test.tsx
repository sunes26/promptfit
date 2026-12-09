import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { SearchShortcut } from "./SearchShortcut";

afterEach(() => {
  cleanup();
  push.mockClear();
});

describe("SearchShortcut (WCAG 2.1.4)", () => {
  it("글자 한 개짜리 / 키로는 검색을 열지 않는다(입력칸 밖에서도)", () => {
    render(<SearchShortcut />);
    const event = new KeyboardEvent("keydown", { key: "/", bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(push).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  it("Ctrl+K·⌘K는 검색 페이지로 이동한다", () => {
    render(<SearchShortcut />);
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    fireEvent.keyDown(document.body, { key: "K", metaKey: true });
    expect(push).toHaveBeenCalledTimes(2);
    expect(push).toHaveBeenCalledWith("/search");
  });

  it("화면에 검색 입력이 있으면 이동하지 않고 초점을 준다", () => {
    const input = document.createElement("input");
    input.type = "search";
    document.body.appendChild(input);
    render(<SearchShortcut />);
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(document.activeElement).toBe(input);
    expect(push).not.toHaveBeenCalled();
    input.remove();
  });

  it("Alt가 함께 눌리면(AltGr 등) 열지 않는다", () => {
    render(<SearchShortcut />);
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true, altKey: true });
    expect(push).not.toHaveBeenCalled();
  });
});
