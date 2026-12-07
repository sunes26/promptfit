import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FONT_WEIGHT_RANGE, collectFiles } from "../../scripts/font-chars.mjs";

const NAMED: Record<string, number> = {
  thin: 100,
  extralight: 200,
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
};

/** 소스에서 쓰는 굵기(Tailwind 이름·font-[숫자]·font-weight 숫자) */
function usedWeights(): Set<number> {
  const used = new Set<number>();
  const files: string[] = collectFiles(path.resolve(__dirname, "../../src"), new Set([".ts", ".tsx", ".mdx", ".css"]));
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const m of text.matchAll(/(?<![\w-])font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)(?![\w-])/g)) {
      used.add(NAMED[m[1]]);
    }
    for (const m of text.matchAll(/font-\[(\d{3})\]/g)) used.add(Number(m[1]));
    for (const m of text.matchAll(/font-?[wW]eight["']?\s*[:=]\s*["']?(\d{3})\b/g)) used.add(Number(m[1]));
  }
  return used;
}

describe("Pretendard subset weight range", () => {
  it("covers every font weight the site uses", () => {
    const [min, max] = FONT_WEIGHT_RANGE as [number, number];
    const used = [...usedWeights()];
    expect(used.length).toBeGreaterThan(0);
    for (const w of used) {
      expect(w).toBeGreaterThanOrEqual(min);
      expect(w).toBeLessThanOrEqual(max);
    }
  });
});
