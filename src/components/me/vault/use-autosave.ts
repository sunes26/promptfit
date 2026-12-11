"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const AUTOSAVE_DELAY_MS = 1500;
/** 요청이 너무 많다는 답을 받으면 이만큼 쉬었다가 한 번 자동으로 다시 시도한다. */
export const RATE_LIMIT_RETRY_MS = 30_000;

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface UseAutosaveOptions<T> {
  /** 편집 중인 값. 바뀔 때마다 새 객체여야 한다. */
  value: T;
  /** 저장하고 성공 여부를 돌려준다. 요청이 너무 많아 실패했으면 "rate_limited". throw하지 않는다. */
  save: (value: T) => Promise<boolean | "rate_limited">;
  delayMs?: number;
  /** false면 값이 바뀌어도 저장하지 않는다. */
  enabled?: boolean;
}

export interface Autosave {
  status: SaveStatus;
  /** 실패한 저장을 바로 다시 시도한다. */
  retry: () => Promise<void>;
  /** 기다리지 않고 지금 저장한다. */
  flush: () => Promise<void>;
}

/**
 * 입력이 멈추고 delayMs(1.5초) 뒤에 value를 저장한다. 저장하는 동안 값이 또 바뀌면 끝난 뒤 이어서 저장하고,
 * 화면을 떠날 때 남은 변경을 한 번 더 저장한다. 처음 받은 value는 이미 저장된 값으로 본다.
 * 탭을 닫거나 다른 곳으로 가는 순간(pagehide)에도 남은 변경을 바로 보낸다.
 */
export function useAutosave<T>({ value, save, delayMs = AUTOSAVE_DELAY_MS, enabled = true }: UseAutosaveOptions<T>): Autosave {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const savedRef = useRef<T>(value);
  const latestRef = useRef<T>(value);
  const saveRef = useRef(save);
  const enabledRef = useRef(enabled);
  const inflightRef = useRef<Promise<void> | null>(null);
  const rateTimerRef = useRef<number | null>(null);
  const runRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    latestRef.current = value;
    saveRef.current = save;
    enabledRef.current = enabled;
  });

  const clearRateTimer = useCallback(() => {
    if (rateTimerRef.current !== null) {
      window.clearTimeout(rateTimerRef.current);
      rateTimerRef.current = null;
    }
  }, []);

  const run = useCallback((): Promise<void> => {
    // 이미 저장 중이면 그 저장이 끝나기를 기다리게 한다(끝난 뒤 이어서 최신 값까지 저장한다).
    if (inflightRef.current) return inflightRef.current;
    const job = (async (): Promise<void> => {
      let target = latestRef.current;
      // 저장하는 동안 값이 또 바뀌었으면 끝난 뒤 이어서 저장한다.
      while (enabledRef.current && !Object.is(target, savedRef.current)) {
        setStatus("saving");
        const result = await saveRef.current(target);
        if (result !== true) {
          setStatus("error");
          if (result === "rate_limited" && rateTimerRef.current === null) {
            rateTimerRef.current = window.setTimeout(() => {
              rateTimerRef.current = null;
              void runRef.current();
            }, RATE_LIMIT_RETRY_MS);
          }
          return;
        }
        clearRateTimer();
        savedRef.current = target;
        target = latestRef.current;
        if (Object.is(target, savedRef.current)) setStatus("saved");
      }
    })().finally(() => {
      inflightRef.current = null;
    });
    inflightRef.current = job;
    return job;
  }, [clearRateTimer]);

  useEffect(() => {
    runRef.current = run;
  }, [run]);

  useEffect(() => {
    if (!enabled || Object.is(value, savedRef.current)) return;
    const timer = window.setTimeout(() => void run(), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, enabled, delayMs, run]);

  useEffect(() => {
    const onPageHide = (): void => void run();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      void run();
    };
  }, [run]);

  useEffect(() => clearRateTimer, [clearRateTimer]);

  return { status, retry: run, flush: run };
}
