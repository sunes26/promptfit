"use client";

import { useCallback, type KeyboardEvent } from "react";

const RESULT = "a[data-result]";

function isSearchInput(el: EventTarget): el is HTMLInputElement {
  return el instanceof HTMLInputElement && el.type === "search";
}

/**
 * 검색창과 결과 링크 사이를 위/아래 화살표로 오간다. Enter는 링크의 기본 동작으로 연다.
 * 첫 결과에서 위로 가면 검색창으로 돌아간다.
 */
export function useResultKeys(
  root: React.RefObject<HTMLElement | null>,
): (event: KeyboardEvent<HTMLElement>) => void {
  return useCallback(
    (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const container = root.current;
      if (!container) return;
      const links = Array.from(container.querySelectorAll<HTMLAnchorElement>(RESULT));
      const input = container.querySelector<HTMLInputElement>('input[type="search"]');
      const fromInput = isSearchInput(event.target);
      const at = links.findIndex((l) => l === event.target);
      if (!fromInput && at < 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = fromInput ? (step === 1 ? 0 : -1) : at + step;
      event.preventDefault();
      if (next < 0) {
        input?.focus();
        return;
      }
      links[Math.min(next, links.length - 1)]?.focus();
    },
    [root],
  );
}
