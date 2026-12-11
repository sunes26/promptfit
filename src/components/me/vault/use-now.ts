"use client";

import { useMemo, useSyncExternalStore } from "react";

const REFRESH_MS = 60_000;

let cached: { at: number; value: number } | null = null;

/** 브라우저의 지금 시각(ms). 1분 안에는 같은 값을 돌려줘서 렌더마다 값이 바뀌지 않게 한다. */
function clientNow(): number {
  const now = Date.now();
  if (cached === null || now - cached.at >= REFRESH_MS) cached = { at: now, value: now };
  return cached.value;
}

const serverNow = (): number => 0;
const subscribeNever = (): (() => void) => () => undefined;

/**
 * 오늘 날짜 비교용 현재 시각. 정적 껍데기 프리렌더에는 시계를 쓰지 않는다(서버 값은 0이고,
 * 이 값을 쓰는 화면은 보관함이 준비된 뒤에만 그려서 쓰이지 않는다).
 */
export function useNow(): Date {
  const ms = useSyncExternalStore(subscribeNever, clientNow, serverNow);
  return useMemo(() => new Date(ms), [ms]);
}
