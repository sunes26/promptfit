"use client";

import { useEffect, useState, type ReactNode } from "react";

/** 개념 다시 보기 같은 곳에서 "더 보기"를 펼치라고 알리는 창 이벤트 */
export const OPEN_MORE_EVENT = "promptfit:open-more";

/** 옛 주소(#concept, #example)로 들어오면 더 보기를 펼친다. */
const LEGACY_HASHES = ["concept", "example", "more"];

export interface MoreProps {
  children?: ReactNode;
  /** 한 페이지 보기처럼 처음부터 펼쳐 둘 때 */
  defaultOpen?: boolean;
}

/**
 * "더 보기": 개념·예시·자가 점검을 접어 둔다. 네이티브 <details>라 스크립트 없이도 내용이 문서에 있다.
 * 클라이언트 쪽 일은 "옛 주소·개념 다시 보기로 펼치기"뿐이다.
 */
export function More({ children, defaultOpen = false }: MoreProps) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("tab") ?? window.location.hash.slice(1);
    const frame = requestAnimationFrame(() => {
      if (LEGACY_HASHES.includes(raw)) setOpen(true);
    });
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_MORE_EVENT, onOpen);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(OPEN_MORE_EVENT, onOpen);
    };
  }, []);

  return (
    <details
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      data-more
      className="group mt-10 rounded-card border border-border-default bg-bg-card"
    >
      <summary className="flex min-h-12 cursor-pointer items-center px-5 text-body font-bold text-text-primary marker:text-accent">
        더 보기
        <span className="ml-2 text-caption font-medium text-text-secondary">개념 · 예시 · 스스로 점검</span>
      </summary>
      <div className="border-t border-border-default px-5 pb-5 pt-6">{children}</div>
    </details>
  );
}
