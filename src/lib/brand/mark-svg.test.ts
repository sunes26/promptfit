import { describe, expect, it } from "vitest";
import { BRAND_BLUE, appIconSvg, markSvg, svgDataUri } from "./mark-svg";

describe("markSvg", () => {
  it("100x100 viewBox에 주어진 색과 mask 참조를 넣는다", () => {
    const svg = markSvg("#ffffff", "x-m");
    expect(svg).toContain('viewBox="0 0 100 100"');
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('<mask id="x-m">');
    expect(svg).toContain('mask="url(#x-m)"');
  });
});

describe("appIconSvg", () => {
  it("브랜드 파랑 둥근 사각 위에 흰 마크를 얹는다", () => {
    const svg = appIconSvg();
    expect(svg).toContain('viewBox="0 0 100 100"');
    expect(svg).toContain(`rx="22" fill="${BRAND_BLUE}"`);
    expect(svg).toContain('transform="translate(14 14) scale(.72)"');
  });
});

describe("svgDataUri", () => {
  it("base64 SVG data URI이고 되돌리면 원본이 나온다", () => {
    const svg = appIconSvg();
    const uri = svgDataUri(svg);
    expect(uri.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(atob(uri.slice("data:image/svg+xml;base64,".length))).toBe(svg);
  });
});
