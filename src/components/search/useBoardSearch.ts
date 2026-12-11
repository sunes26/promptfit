"use client";

import { useEffect, useState } from "react";
import { normalizeBoardSearchQuery } from "@/lib/board/search-params";
import {
  BOARD_SEARCH_API_PATH,
  parseBoardSearchResponse,
  type BoardSearchState,
} from "@/lib/search/board-results";

/** 입력이 이만큼 멈추면 게시판을 부른다(타자마다 부르지 않는다). */
export const BOARD_SEARCH_DELAY_MS = 300;

interface Settled {
  /** 이 결과를 받은 검색어 */
  query: string;
  state: BoardSearchState;
}

const UNAVAILABLE: BoardSearchState = { status: "unavailable" };

async function fetchBoard(query: string, signal: AbortSignal): Promise<BoardSearchState> {
  try {
    const res = await fetch(`${BOARD_SEARCH_API_PATH}?q=${encodeURIComponent(query)}`, { signal });
    if (!res.ok) return UNAVAILABLE;
    const parsed = parseBoardSearchResponse(await res.json());
    return parsed ? { status: "ready", ...parsed } : UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  }
}

/**
 * 통합 검색의 게시판 결과. 정적 검색과 따로 서버에서 받는다.
 * 실패(설정 없음·조회 실패·요청 한도·네트워크)는 모두 unavailable → 화면은 게시판 묶음만 숨긴다.
 * 검색어가 바뀌면 앞 요청은 취소하고, 늦게 온 앞 결과로 덮어쓰지 않는다.
 */
export function useBoardSearch(rawQuery: string): BoardSearchState {
  const query = normalizeBoardSearchQuery(rawQuery) ?? "";
  const [settled, setSettled] = useState<Settled | null>(null);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchBoard(query, controller.signal).then((state) => {
        if (!controller.signal.aborted) setSettled({ query, state });
      });
    }, BOARD_SEARCH_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  if (!query) return { status: "idle" };
  return settled?.query === query ? settled.state : { status: "loading" };
}
