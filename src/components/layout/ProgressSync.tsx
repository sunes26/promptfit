"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring";
import { useAuthSession } from "./AuthSession";

/**
 * 로그인 회원이면 학습 기록을 계정과 맞춘다(src/lib/progress/sync.ts). 그리는 것은 없다.
 * 동기화 코드는 로그인했을 때만 내려받는다(비회원 번들에서 제외).
 */
export function ProgressSync() {
  const { member } = useAuthSession();
  const userId = member?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/progress/sync")
      .then(({ startProgressSync }) => {
        if (cancelled) return;
        stop = startProgressSync(userId).stop;
      })
      .catch((error: unknown) => reportError(error, { scope: "progress.sync.load" }));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [userId]);

  return null;
}
