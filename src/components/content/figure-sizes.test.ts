import { describe, expect, it } from "vitest";
import { figureSizes, zoomSizes } from "./figure-sizes";

describe("figureSizes", () => {
  it("좁은 화면에서는 화면 폭에서 여백을 뺀 값, 넓은 화면에서는 그림 가로(최대 760px)", () => {
    expect(figureSizes(1400)).toBe("(max-width: 760px) calc(100vw - 2rem), 760px");
    expect(figureSizes(500)).toBe("(max-width: 760px) calc(100vw - 2rem), 500px");
  });
});

describe("zoomSizes", () => {
  it("확대 그림은 원본 가로 그대로 받는다", () => {
    expect(zoomSizes(1400)).toBe("1400px");
  });
});
