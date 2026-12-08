import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MobileBottomBar } from "./MobileBottomBar";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("MobileBottomBar", () => {
  it("실제로 잰 높이를 --mobile-bar-h로 알리고, 사라지면 거둔다", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      height: 96.4,
    } as DOMRect);
    const { unmount } = render(<MobileBottomBar prev={<span>이전</span>} next={<span>다음</span>} />);
    expect(document.documentElement.style.getPropertyValue("--mobile-bar-h")).toBe("97px");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--mobile-bar-h")).toBe("");
  });

  it("globals.css가 찾는 data-mobile-bar=fixed 표지를 단다", () => {
    const { container } = render(<MobileBottomBar next={<span>다음</span>} />);
    expect(container.querySelector('[data-mobile-bar="fixed"]')).not.toBeNull();
  });

  it("글자가 커져 좁아지면 다음 버튼이 아랫줄로 내려가도록 줄바꿈을 허용한다", () => {
    const { container } = render(<MobileBottomBar prev={<span>이전</span>} next={<span>다음</span>} />);
    const row = container.querySelector('[data-mobile-bar="fixed"] > div') as HTMLElement;
    expect(row.className).toContain("flex-wrap");
    expect(row.lastElementChild?.className).toContain("ml-auto");
  });

  it("막대 폭에 맞춰 글을 줄일 수 있게 @container 안에 둔다", () => {
    const { container } = render(<MobileBottomBar prev={<span>이전</span>} next={<span>다음</span>} />);
    const row = container.querySelector('[data-mobile-bar="fixed"] > div') as HTMLElement;
    expect(row.className).toContain("@container");
  });
});
