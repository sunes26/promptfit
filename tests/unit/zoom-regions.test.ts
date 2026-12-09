import { describe, expect, it } from "vitest";
import {
  ZOOM_TIMING,
  buildZoomPlan,
  regionTransform,
  type ZoomRegion,
} from "@/components/content/zoom-regions";

const FULL = "translate(0%, 0%) scale(1)";

describe("regionTransform", () => {
  it("영역 왼쪽 위가 그림 왼쪽 위로 오도록 옮기고 키운다", () => {
    expect(regionTransform({ x: 50, y: 25, w: 50 })).toBe("translate(-100%, -50%) scale(2)");
  });

  it("전체 영역이면 변화가 없다", () => {
    expect(regionTransform({ x: 0, y: 0, w: 100 })).toBe(FULL);
  });

  it("-0은 0으로 적는다", () => {
    expect(regionTransform({ x: 0, y: 0, w: 40 })).toBe("translate(0%, 0%) scale(2.5)");
  });
});

describe("buildZoomPlan", () => {
  it("영역이 없으면 계획이 없다", () => {
    expect(buildZoomPlan([])).toBeNull();
  });

  it("전체 → 확대 → 전체로 이어지고 시작과 끝이 같은 모양이다", () => {
    const plan = buildZoomPlan([{ x: 70, y: 0, w: 30 }]);
    expect(plan).not.toBeNull();
    const frames = plan!.keyframes;
    expect(frames[0]).toMatchObject({ offset: 0, transform: FULL });
    expect(frames.at(-1)).toMatchObject({ offset: 1, transform: FULL });
    expect(frames.some((f) => f.transform === regionTransform({ x: 70, y: 0, w: 30 }))).toBe(true);
  });

  it("오프셋이 0에서 1까지 줄지 않고 늘어난다", () => {
    const plan = buildZoomPlan([
      { x: 0, y: 0, w: 50 },
      { x: 50, y: 0, w: 50 },
    ])!;
    const offsets = plan.keyframes.map((f) => f.offset);
    expect([...offsets].sort((a, b) => a - b)).toEqual(offsets);
    expect(offsets[0]).toBe(0);
    expect(offsets.at(-1)).toBe(1);
  });

  it("전체 길이는 머무는 시간과 움직이는 시간의 합이다", () => {
    const regions: ZoomRegion[] = [
      { x: 0, y: 0, w: 50 },
      { x: 50, y: 0, w: 50 },
    ];
    const plan = buildZoomPlan(regions)!;
    const { holdFullMs, moveMs, holdZoomMs, endMs } = ZOOM_TIMING;
    const expected = holdFullMs + regions.length * (moveMs + holdZoomMs) + moveMs + endMs;
    expect(plan.durationMs).toBe(expected);
  });

  it("움직이는 구간은 부드러운 곡선, 머무는 구간은 직선이다", () => {
    const plan = buildZoomPlan([{ x: 0, y: 0, w: 50 }])!;
    const easings = plan.keyframes.map((f) => f.easing);
    expect(easings).toContain("linear");
    expect(easings.some((e) => e?.startsWith("cubic-bezier"))).toBe(true);
  });
});
