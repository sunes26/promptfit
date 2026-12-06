import type { ReactNode } from "react";

interface MobileBottomBarProps {
  /** 왼쪽 슬롯: 이전 버튼 또는 안내 문구 */
  prev?: ReactNode;
  /** 오른쪽 슬롯: 다음 버튼 */
  next?: ReactNode;
}

/** 레슨 모바일 이전/다음 막대. 푸터 여백과 초점 스크롤 여백은 globals.css의 [data-mobile-bar="fixed"]가 맡는다. */
export function MobileBottomBar({ prev, next }: MobileBottomBarProps) {
  return (
    <div
      data-mobile-bar="fixed"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-default bg-bg-page pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="flex min-h-16 items-center justify-between gap-3 px-5 py-2">
        <div className="min-w-0 text-caption text-text-secondary">{prev}</div>
        <div className="shrink-0">{next}</div>
      </div>
    </div>
  );
}
