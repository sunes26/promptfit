"use client";

import { useCallback, useSyncExternalStore } from "react";

/** 미디어 쿼리가 맞는지. 서버와 matchMedia가 없는 환경에서는 false. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia?.(query);
      if (!mql) return () => undefined;
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(() => window.matchMedia?.(query).matches ?? false, [query]);
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
