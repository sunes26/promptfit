"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const SEARCH_INPUT = 'input[type="search"]';

/**
 * Ctrl K / ⌘K 로 검색을 연다. 글자 한 개짜리 단축키("/")는 두지 않는다(WCAG 2.1.4: 음성 입력 오작동 방지).
 * 화면에 검색 입력이 있으면 거기로 초점을 옮기고, 없으면 검색 페이지로 이동한다
 * (검색 페이지는 열리면 검색창에 초점을 둔다). 아무것도 그리지 않는다.
 */
export function SearchShortcut() {
  const router = useRouter();

  useEffect(() => {
    function focusOrOpen(event: KeyboardEvent): void {
      event.preventDefault();
      const input = document.querySelector<HTMLInputElement>(SEARCH_INPUT);
      if (input) {
        input.focus();
        input.select();
        return;
      }
      router.push("/search");
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.defaultPrevented || event.isComposing) return;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && !event.altKey && event.key.toLowerCase() === "k") focusOrOpen(event);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
