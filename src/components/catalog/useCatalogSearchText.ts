"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SearchTextStatus = "idle" | "loading" | "ready" | "error";

export interface CatalogSearchText {
  /** 슬러그 → 상세 검색 글. 받기 전·실패하면 빈 객체 */
  texts: Readonly<Record<string, string>>;
  /** 초점이 올 때: 아직 안 받았으면 받는다. 실패했다면 마지막 시도 10초 뒤부터 다시 받는다 */
  warmUp: () => void;
  /** 글자를 칠 때: 한 번도 요청하지 않았을 때만 받는다. 실패한 뒤에는 다시 받지 않는다 */
  loadOnInput: () => void;
  status: SearchTextStatus;
}

const EMPTY: Readonly<Record<string, string>> = Object.freeze({});

async function fetchTexts(url: string, signal: AbortSignal): Promise<Record<string, string>> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`search text ${res.status}`);
  const body: unknown = await res.json();
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error("search text shape");
  const entries = Object.entries(body as Record<string, unknown>);
  if (!entries.every(([, v]) => typeof v === "string")) throw new Error("search text shape");
  return Object.fromEntries(entries) as Record<string, string>;
}

/** 실패한 뒤 다시 받아 보는 최소 간격(밀리초) */
export const RETRY_GAP_MS = 10_000;

/**
 * 목록에는 상세 검색 글이 없으므로 검색창을 건드릴 때 url에서 받아 온다.
 * - warmUp: 입력칸에 초점이 올 때 부른다. 첫 글자를 치기 전에 미리 받아 두고, 실패했다면 10초에 한 번만 다시 받는다.
 * - loadOnInput: 글자를 칠 때 부른다. 한 번도 요청하지 않았을 때만 받고, 실패한 뒤에는 글자마다 다시 받지 않는다.
 * 받는 동안·실패했을 때도 이름·설명 같은 기본 칸으로는 검색이 된다. 화면에서 벗어나면 요청을 끊는다.
 */
export function useCatalogSearchText(url: string | undefined): CatalogSearchText {
  const [texts, setTexts] = useState<Readonly<Record<string, string>>>(EMPTY);
  const [status, setStatus] = useState<SearchTextStatus>("idle");
  const busy = useRef(false);
  const done = useRef(false);
  const lastAttemptAt = useRef<number | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      controller.current?.abort();
    },
    [],
  );

  const start = useCallback(
    (target: string): void => {
      busy.current = true;
      lastAttemptAt.current = Date.now();
      const ctrl = new AbortController();
      controller.current = ctrl;
      setStatus("loading");
      fetchTexts(target, ctrl.signal)
        .then((loaded) => {
          done.current = true;
          busy.current = false;
          setTexts(loaded);
          setStatus("ready");
        })
        .catch((err: unknown) => {
          if (ctrl.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) return;
          busy.current = false;
          setStatus("error");
        });
    },
    [],
  );

  const warmUp = useCallback((): void => {
    if (!url || busy.current || done.current) return;
    const last = lastAttemptAt.current;
    if (last !== null && Date.now() - last < RETRY_GAP_MS) return;
    start(url);
  }, [url, start]);

  const loadOnInput = useCallback((): void => {
    if (!url || busy.current || done.current || lastAttemptAt.current !== null) return;
    start(url);
  }, [url, start]);

  return { texts, warmUp, loadOnInput, status };
}
