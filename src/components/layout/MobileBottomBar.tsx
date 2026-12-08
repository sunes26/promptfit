"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface MobileBottomBarProps {
  /** 왼쪽 슬롯: 이전 버튼 또는 안내 문구 */
  prev?: ReactNode;
  /** 오른쪽 슬롯: 다음 버튼 */
  next?: ReactNode;
}

/** globals.css가 본문 아래 여백·초점 스크롤 여백에 쓰는 막대 높이(safe-area 포함). */
const BAR_HEIGHT_VAR = "--mobile-bar-h";

/**
 * 레슨 모바일 이전/다음 막대. 푸터 여백과 초점 스크롤 여백은 globals.css의 [data-mobile-bar="fixed"]가 맡는다.
 * 막대 높이는 글자 크기·버튼 줄바꿈에 따라 달라지므로 실제 높이를 재서 `--mobile-bar-h`로 알려 준다
 * (재기 전·스크립트 없이는 css의 기본값 65px + safe-area).
 */
export function MobileBottomBar({ prev, next }: MobileBottomBarProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = (): void => {
      root.style.setProperty(BAR_HEIGHT_VAR, `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    publish();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      root.style.removeProperty(BAR_HEIGHT_VAR);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-mobile-bar="fixed"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-default bg-bg-page pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="@container flex min-h-16 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 py-2">
        {/* @container: 자식이 막대 폭(rem)에 맞춰 짧은 글로 바뀐다(100·125%는 한 줄). 그래도 안 들어가는 150%에선 다음 버튼이 아랫줄 오른쪽으로 내려간다(가로 스크롤 방지). */}
        <div className="min-w-0 max-w-full text-caption text-text-secondary">{prev}</div>
        <div className="ml-auto max-w-full shrink-0">{next}</div>
      </div>
    </div>
  );
}
