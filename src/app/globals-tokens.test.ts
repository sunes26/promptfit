import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = fs.readFileSync(path.join(__dirname, "globals.css"), "utf8");

describe("globals.css 글자 크기 토큰", () => {
  const sizes = [...css.matchAll(/--text-([a-z0-9-]+):\s*([^;]+);/g)].filter(([, name]) => !name.includes("--"));

  it("글자 크기 토큰이 있다", () => {
    expect(sizes.length).toBeGreaterThanOrEqual(10);
  });

  it("모두 rem이라 브라우저 글자 크기 125%·150%를 따라간다", () => {
    for (const [, name, value] of sizes) expect(value.trim(), `--text-${name}`).toMatch(/^\d+(\.\d+)?rem$/);
  });

  it("본문은 17px(1.0625rem)", () => {
    expect(css).toMatch(/--text-body:\s*1\.0625rem;/);
  });

  it("레슨 메타 줄용 진한 글자색 토큰이 대비 7 이상이다", () => {
    const hex = css.match(/--color-text-meta:\s*#([0-9a-f]{6});/i)?.[1];
    expect(hex).toBeDefined();
    const lin = (c: number) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(hex!.slice(i, i + 2), 16)));
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    expect(1.05 / (luminance + 0.05)).toBeGreaterThanOrEqual(7);
  });

  it("placeholder 글자색이 흰 바탕·검색 바탕(#f2f5fa)에서 4.5:1 이상이다", () => {
    const hex = css.match(/--color-text-placeholder:\s*#([0-9a-f]{6});/i)?.[1];
    expect(hex).toBeDefined();
    const lum = (h: string) => {
      const lin = (c: number) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16)));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (fg: string, bg: string) => {
      const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
      return (hi + 0.05) / (lo + 0.05);
    };
    expect(ratio(hex!, "ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(ratio(hex!, "f2f5fa")).toBeGreaterThanOrEqual(4.5);
  });

  it("레슨 막대 높이 변수를 본문 여백에 쓴다", () => {
    expect(css).toContain("var(--mobile-bar-h");
  });

  it("작은 글 토큰(caption·label)은 0.875rem(14px) 이상이고 줄 높이는 1.5 이상이다", () => {
    for (const name of ["caption", "label"]) {
      const size = css.match(new RegExp(String.raw`--text-${name}:\s*([\d.]+)rem`));
      const line = css.match(new RegExp(String.raw`--text-${name}--line-height:\s*([\d.]+)`));
      expect(Number(size?.[1])).toBeGreaterThanOrEqual(0.875);
      expect(Number(line?.[1])).toBeGreaterThanOrEqual(1.5);
    }
  });
});
