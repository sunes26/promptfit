"use client";

import { useId, type ReactNode } from "react";
import clsx from "clsx";
import { Overlay, OverlayCloseButton } from "./Overlay";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** 제목 오른쪽 보조 글 (예: "40% 읽음") */
  meta?: string;
  children: ReactNode;
  className?: string;
}

/** 모바일 아래서 올라오는 시트. 위쪽 모서리 14, 손잡이 포함. */
export function BottomSheet({ open, onClose, title, meta, children, className }: BottomSheetProps) {
  const titleId = useId();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      placement="bottom"
      panelClassName={clsx(
        "flex max-h-[85dvh] w-full flex-col rounded-t-chat pb-[env(safe-area-inset-bottom)] shadow-popover",
        className,
      )}
    >
      <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-control bg-border-strong" />
      <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-3">
        <h2 id={titleId} className="text-h4 font-semibold text-text-primary">
          {title}
        </h2>
        <div className="flex items-center gap-1">
          {meta ? <span className="text-caption text-text-secondary">{meta}</span> : null}
          <OverlayCloseButton onClick={onClose} className="-mr-2" />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
    </Overlay>
  );
}
