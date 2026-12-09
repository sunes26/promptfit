/** 그림 안에서 확대해 보여 줄 곳. 모두 그림 크기에 대한 백분율이고, 가로세로비는 그림과 같다. */
export interface ZoomRegion {
  /** 왼쪽 끝 */
  x: number;
  /** 위쪽 끝 */
  y: number;
  /** 가로 폭. 작을수록 많이 확대된다 */
  w: number;
}

/** Web Animations의 Keyframe과 맞도록 인덱스 시그니처를 둔다 */
export interface ZoomKeyframe {
  [property: string]: string | number | null | undefined;
  offset: number;
  transform: string;
  easing: string;
}

export interface ZoomPlan {
  durationMs: number;
  keyframes: ZoomKeyframe[];
}

export const ZOOM_TIMING = {
  /** 처음에 전체 화면을 보여 주는 시간 */
  holdFullMs: 1200,
  /** 한 번 옮겨 가는 시간 */
  moveMs: 900,
  /** 확대한 채로 머무는 시간 */
  holdZoomMs: 2200,
  /** 전체 화면으로 돌아온 뒤 쉬는 시간 */
  endMs: 700,
} as const;

/** 시작과 끝이 천천히, 가운데가 빠르게(ease-in-out) */
const MOVE_EASING = "cubic-bezier(0.45, 0, 0.2, 1)";
const HOLD_EASING = "linear";

const FULL_TRANSFORM = "translate(0%, 0%) scale(1)";

function num(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** transform-origin을 왼쪽 위로 둔 그림에 쓰는 변형. 영역 왼쪽 위가 그림 왼쪽 위로 온다. */
export function regionTransform(region: ZoomRegion): string {
  const scale = 100 / region.w;
  return `translate(${num(-region.x * scale)}%, ${num(-region.y * scale)}%) scale(${num(scale)})`;
}

/** 전체 → (영역마다 이동, 머묾) → 전체로 돌아오는 Web Animations 키프레임을 만든다. */
export function buildZoomPlan(regions: readonly ZoomRegion[]): ZoomPlan | null {
  if (regions.length === 0) return null;
  const { holdFullMs, moveMs, holdZoomMs, endMs } = ZOOM_TIMING;
  const durationMs = holdFullMs + regions.length * (moveMs + holdZoomMs) + moveMs + endMs;

  const points: { at: number; transform: string; easing: string }[] = [
    { at: 0, transform: FULL_TRANSFORM, easing: HOLD_EASING },
    { at: holdFullMs, transform: FULL_TRANSFORM, easing: MOVE_EASING },
  ];
  let t = holdFullMs;
  for (const region of regions) {
    const transform = regionTransform(region);
    t += moveMs;
    points.push({ at: t, transform, easing: HOLD_EASING });
    t += holdZoomMs;
    points.push({ at: t, transform, easing: MOVE_EASING });
  }
  t += moveMs;
  points.push({ at: t, transform: FULL_TRANSFORM, easing: HOLD_EASING });
  points.push({ at: durationMs, transform: FULL_TRANSFORM, easing: HOLD_EASING });

  return {
    durationMs,
    keyframes: points.map((p) => ({ offset: p.at / durationMs, transform: p.transform, easing: p.easing })),
  };
}
