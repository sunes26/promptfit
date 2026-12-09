import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Figure } from "./Figure";

afterEach(cleanup);

describe("Figure", () => {
  it("next/image로 그리되 가로·세로·alt·sizes를 유지한다(레이아웃 이동 없음)", () => {
    render(<Figure src="/img/a.webp" alt="설명" width={1400} height={580} caption="캡션" number={2} />);
    const img = screen.getByAltText("설명");
    expect(img.getAttribute("width")).toBe("1400");
    expect(img.getAttribute("height")).toBe("580");
    expect(img.getAttribute("sizes")).toContain("100vw");
    expect(img.getAttribute("srcset")).toContain("/_next/image");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(screen.getByText(/그림 2\./)).toBeTruthy();
  });
});
