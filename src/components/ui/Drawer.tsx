"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import clsx from "clsx";
import { Overlay, OverlayCloseButton } from "./Overlay";
import type { RestoreTarget } from "./useRestoreFocus";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  /** 여는 쪽. 기본은 오른쪽 */
  side?: "left" | "right";
  /** 있으면 머리줄에는 이 작은 글씨를 두고, 제목은 본문 맨 위에 크게 보여 준다 */
  headerLabel?: string;
  /** 제목 앞에 붙는 작은 그림(예: 서비스 로고) */
  titleIcon?: ReactNode;
  /** false면 뒤 화면을 어둡게 하지 않고 막지도 않는다(비모달) */
  dim?: boolean;
  /** 비모달일 때 눌러도 닫지 않을 요소(CSS 선택자) */
  keepOpenSelector?: string;
  /** 닫을 때 초점을 돌려줄 요소를 찾는 함수(예: 지금 보는 카드). 없으면 열기 전 초점 요소 */
  restoreTarget?: RestoreTarget;
  /** 이 값이 바뀌면 본문 스크롤을 맨 위로 되돌린다(예: 같은 서랍에서 다른 항목으로 바꿀 때) */
  resetKey?: string;
}

/** 서랍, 폭 560. 기본은 오른쪽에서 열린다. */
export function Drawer({
  open,
  onClose,
  title,
  children,
  className,
  side = "right",
  headerLabel,
  titleIcon,
  dim = true,
  keepOpenSelector,
  restoreTarget,
  resetKey,
}: DrawerProps) {
  const titleId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [resetKey]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      placement={side}
      dim={dim}
      keepOpenSelector={keepOpenSelector}
      restoreTarget={restoreTarget}
      panelClassName={clsx(
        "flex h-full w-full max-w-[560px] flex-col border-border-default shadow-popover",
        side === "left" ? "border-r" : "border-l",
        className,
      )}
    >
      {headerLabel ? (
        <>
          <div className="flex items-center justify-between gap-4 px-6 pt-3 md:px-8">
            <p className="text-caption text-text-secondary">{headerLabel}</p>
            <OverlayCloseButton onClick={onClose} className="-mr-2" />
          </div>
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-2 md:px-8">
            <h2 id={titleId} className="flex items-center gap-2.5 text-h3 font-bold text-text-primary">
              {titleIcon}
              {title}
            </h2>
            {children}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4 border-b border-border-default px-6 py-3">
            <h2 id={titleId} className="text-h4 font-bold text-text-primary">
              {title}
            </h2>
            <OverlayCloseButton onClick={onClose} className="-mr-2" />
          </div>
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            {children}
          </div>
        </>
      )}
    </Overlay>
  );
}
