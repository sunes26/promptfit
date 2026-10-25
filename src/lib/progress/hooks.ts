"use client";

import { useSyncExternalStore } from "react";
import { progressStore } from "./store";
import type { ProgressState } from "./types";

export function useProgress(): ProgressState {
  return useSyncExternalStore(
    progressStore.subscribe,
    progressStore.getSnapshot,
    progressStore.getServerSnapshot,
  );
}

const subscribeNever = (): (() => void) => () => undefined;

/** 서버와 첫 클라이언트 렌더에서는 false, 하이드레이션 이후 true. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}
