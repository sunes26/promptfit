import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Checkbox } from "./Checkbox";
import { QuizOption } from "../learn/QuizOption";

afterEach(cleanup);

const css = fs.readFileSync(path.join(__dirname, "../../app/globals.css"), "utf8");
const token = (name: string) => css.match(new RegExp(String.raw`--color-${name}:\s*#([0-9a-f]{6})`, "i"))![1];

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

describe("A11-02 체크박스·라디오 경계 대비 (WCAG 1.4.11, 3:1)", () => {
  it("이전 경계(border-strong)는 흰 바탕에서 3:1 미달이었고, border-input은 3:1 이상이다", () => {
    expect(ratio(token("border-strong"), "ffffff")).toBeLessThan(3); // 1.39
    expect(ratio(token("border-input"), "ffffff")).toBeGreaterThanOrEqual(3); // 4.02
  });

  it("체크박스 상자는 border-input을 쓴다", () => {
    const { container } = render(<Checkbox label="동의" />);
    const box = container.querySelector("span[aria-hidden='true']")!;
    expect(box.className).toContain("border-border-input");
    expect(box.className).not.toMatch(/(?<![:-])border-border-strong/);
  });

  it("퀴즈 선택지의 미선택 라디오 원은 border-input을 쓴다", () => {
    const { container } = render(<QuizOption label="보기" />);
    const mark = container.querySelector("button > span[aria-hidden='true']")!;
    expect(mark.className).toContain("border-border-input");
    expect(mark.className).not.toContain("border-border-strong");
  });
});
