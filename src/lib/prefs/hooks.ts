"use client";

import { useSyncExternalStore } from "react";
import { prefsStore } from "./store";
import type { Prefs, ToolPref } from "./types";

/** 서버와 첫 클라이언트 렌더에서는 빈 선택값, 하이드레이션 뒤 저장된 값. */
export function usePrefs(): Prefs {
  return useSyncExternalStore(prefsStore.subscribe, prefsStore.getSnapshot, prefsStore.getServerSnapshot);
}

/** 고른 도구. 아직 안 골랐거나 서버 렌더면 undefined. */
export function useToolPref(): ToolPref | undefined {
  return usePrefs().tool;
}
