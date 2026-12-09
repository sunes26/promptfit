"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** globals.css가 초점 스크롤 여백·본문 아래 여백에 쓰는 띠 쌓임 높이. */
const NOTICES_HEIGHT_VAR = "--lesson-notices-h";

export interface LessonNoticesProps {
  /** SafetyGateBanner·PrerequisiteNote처럼 하이드레이션 뒤에야 나타날 수 있는 안내 띠들 */
  children: ReactNode;
}

/**
 * 강의 안내 띠(안전 카드·앞 강)를 담는 고정 알림 컨테이너.
 * 띠는 localStorage 진도를 읽은 뒤에야 뜨므로, 본문 흐름 안에 두면 헤더·본문을 밀어 레이아웃이 튄다(CLS).
 * 그래서 화면 아래에 고정해 흐름 밖에 둔다. 띠가 모두 null이면 래퍼는 높이 0이고 배경·여백·그림자도 없다.
 *
 * 위치: 모바일(md 미만)에는 레슨 이전/다음 막대(MobileBottomBar, fixed bottom-0, z-30)가 있다.
 * 그 막대는 실제 높이를 `--mobile-bar-h`(safe-area 포함)로 알려 주고, 재기 전 기본값은 테두리 1 + 높이 64 + safe-area = 65px + safe-area.
 * 띠는 그 높이 위 12px에 뜬다. md 이상에는 아래 막대가 없어 바닥에서 24px(bottom-6).
 * z-40: 아래 막대(z-30)보다 위, 토스트(z-60)·오버레이(z-50)보다 아래.
 * DOM 순서는 읽기 순서를 위해 article 맨 앞에 둔다(고정 위치라 화면 위치와 무관).
 * 띠 쌓임 높이(0~2장)는 실제로 재서 `--lesson-notices-h`로 알린다. globals.css는 그 값으로 scroll-padding-bottom(초점이 띠에 가리지 않게)과
 * body 아래 여백(푸터 끝이 띠 위로 올라올 수 있게)을 잡는다. 흐름 밖(fixed)이라 이 여백은 보이는 내용을 밀지 않는다(CLS 0).
 */
export function LessonNotices({ children }: LessonNoticesProps) {
  const stackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stackRef.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = (): void => {
      root.style.setProperty(NOTICES_HEIGHT_VAR, `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    publish();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      root.style.removeProperty(NOTICES_HEIGHT_VAR);
    };
  }, []);

  return (
    <div
      data-lesson-notices
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--mobile-bar-h,calc(65px_+_env(safe-area-inset-bottom)))_+_12px)] z-40 flex justify-center px-4 md:bottom-6"
    >
      <div ref={stackRef} className="pointer-events-auto flex w-full max-w-[760px] flex-col gap-2">{children}</div>
    </div>
  );
}
