"use client";

import { useId, type ReactNode } from "react";
import clsx from "clsx";
import { Overlay, OverlayCloseButton } from "./Overlay";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}

/** 오른쪽 서랍, 폭 560. */
export function Drawer({ open, onClose, title, children, className }: DrawerProps) {
  const titleId = useId();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      placement="right"
      panelClassName={clsx(
        "flex h-full w-full max-w-[560px] flex-col border-l border-border-default shadow-popover",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-4 border-b border-border-default px-6 py-3">
        <h2 id={titleId} className="text-h4 font-semibold text-text-primary">
          {title}
        </h2>
        <OverlayCloseButton onClick={onClose} className="-mr-2" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">{children}</div>
    </Overlay>
  );
}
