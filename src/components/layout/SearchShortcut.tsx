"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const SEARCH_INPUT = 'input[type="search"]';

/**
 * Ctrl K / ⌘K: 화면에 검색 입력이 있으면 거기로 초점을 옮기고, 없으면 검색 페이지로 이동한다.
 * 헤더의 "Ctrl K" 안내와 짝을 이룬다. 아무것도 그리지 않는다.
 */
export function SearchShortcut() {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      const input = document.querySelector<HTMLInputElement>(SEARCH_INPUT);
      if (input) {
        input.focus();
        input.select();
        return;
      }
      router.push("/search");
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
