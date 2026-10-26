"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyText } from "./copy-text";

export type CopyStatus = "idle" | "copied" | "failed";

const RESET_MS = 2000;

export interface UseCopyResult {
  status: CopyStatus;
  copy: (text: string) => Promise<boolean>;
}

export function useCopy(): UseCopyResult {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(async (text: string) => {
    const ok = await copyText(text);
    setStatus(ok ? "copied" : "failed");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), RESET_MS);
    return ok;
  }, []);

  return { status, copy };
}
