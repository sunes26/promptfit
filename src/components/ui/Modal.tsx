"use client";

import { useId, type ReactNode } from "react";
import clsx from "clsx";
import { Overlay, OverlayCloseButton } from "./Overlay";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** 머리줄 제목. titleId를 넘기면 비워 두고 본문에서 제목을 직접 그린다. */
  title?: string;
  /** 본문 안의 제목 요소 id. 넘기면 머리줄에 제목을 그리지 않고 이 요소로 대화상자 이름을 붙인다. */
  titleId?: string;
  /** 제목 위의 작은 글 (예: "3강 · 확인 퀴즈") */
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, titleId, eyebrow, children, className }: ModalProps) {
  const ownId = useId();
  const labelledBy = titleId ?? ownId;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={labelledBy}
      placement="center"
      panelClassName={clsx(
        "max-h-[calc(100dvh-32px)] w-full max-w-[480px] overflow-y-auto rounded-card p-8 shadow-popover max-sm:p-6",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow ? <p className="text-caption text-text-secondary">{eyebrow}</p> : null}
          {titleId === undefined ? (
            <h2 id={ownId} className="text-h4 font-semibold text-text-primary">
              {title}
            </h2>
          ) : null}
        </div>
        <OverlayCloseButton onClick={onClose} className="-mr-2 -mt-2" />
      </div>
      <div className="mt-4">{children}</div>
    </Overlay>
  );
}
