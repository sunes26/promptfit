"use client";

import { useId, type ReactNode } from "react";
import clsx from "clsx";
import { Overlay, OverlayCloseButton } from "./Overlay";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** 제목 위의 작은 글 (예: "3강 · 확인 퀴즈") */
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, eyebrow, children, className }: ModalProps) {
  const titleId = useId();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      placement="center"
      panelClassName={clsx(
        "max-h-[calc(100dvh-32px)] w-full max-w-[480px] overflow-y-auto rounded-card p-8 shadow-popover max-sm:p-6",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow ? <p className="text-caption text-text-secondary">{eyebrow}</p> : null}
          <h2 id={titleId} className="text-h4 font-semibold text-text-primary">
            {title}
          </h2>
        </div>
        <OverlayCloseButton onClick={onClose} className="-mr-2 -mt-2" />
      </div>
      <div className="mt-4">{children}</div>
    </Overlay>
  );
}
