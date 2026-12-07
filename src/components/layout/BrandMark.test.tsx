import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BrandMark } from "./BrandMark";

afterEach(cleanup);

function maskRefOf(svg: SVGSVGElement): { maskId: string; ref: string } {
  const mask = svg.querySelector("mask");
  const user = svg.querySelector("[mask]");
  expect(mask).not.toBeNull();
  expect(user).not.toBeNull();
  return { maskId: mask!.id, ref: user!.getAttribute("mask") ?? "" };
}

describe("BrandMark", () => {
  it("스크린리더에서 숨겨진 svg를 그리고 className을 그대로 넘긴다", () => {
    const { container } = render(<BrandMark className="size-4" />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg).toHaveAttribute("viewBox", "0 0 100 100");
    expect(svg).toHaveAttribute("fill", "currentColor");
    expect(svg).toHaveClass("size-4");
  });

  it("mask 요소의 id와 mask=url(#...) 참조가 같고, id는 url()에 안전한 글자만 쓴다", () => {
    const { container } = render(<BrandMark />);
    const { maskId, ref } = maskRefOf(container.querySelector("svg")!);
    expect(maskId).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(ref).toBe(`url(#${maskId})`);
  });

  it("같은 화면의 두 마크는 서로 다른 mask id를 가진다", () => {
    const { container } = render(
      <>
        <BrandMark />
        <BrandMark />
      </>,
    );
    const [a, b] = [...container.querySelectorAll("svg")].map((svg) => maskRefOf(svg).maskId);
    expect(a).not.toBe(b);
  });
});
