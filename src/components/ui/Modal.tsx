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
  /** compact: 확인 창처럼 문장 한두 줄과 버튼만 있는 작은 창(안쪽 여백 24px, 폭 440px) */
  size?: "default" | "compact";
  children: ReactNode;
  className?: string;
}

const PANEL_SIZE: Record<NonNullable<ModalProps["size"]>, string> = {
  default: "max-w-[480px] p-8 max-sm:p-6",
  compact: "max-w-[440px] p-6",
};

export function Modal({
  open,
  onClose,
  title,
  titleId,
  eyebrow,
  size = "default",
  children,
  className,
}: ModalProps) {
  const ownId = useId();
  const labelledBy = titleId ?? ownId;
  // 머리줄에 그릴 글이 없으면 닫기 버튼만 위 오른쪽에 띄워, 빈 머리줄이 높이를 차지하지 않게 한다.
  // 이때 본문의 제목은 오른쪽에 닫기 버튼 자리(pr-20)를 비워 둬야 한다.
  const headless = titleId !== undefined && !eyebrow;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      labelledBy={labelledBy}
      placement="center"
      panelClassName={clsx(
        "max-h-[calc(100dvh-32px)] w-full overflow-y-auto rounded-panel shadow-popover",
        PANEL_SIZE[size],
        className,
      )}
    >
      {headless ? (
        <>
          <OverlayCloseButton onClick={onClose} className="absolute right-4 top-4" />
          {children}
        </>
      ) : (
        <ModalHeaderLayout
          title={title}
          showTitle={titleId === undefined}
          titleId={ownId}
          eyebrow={eyebrow}
          onClose={onClose}
        >
          {children}
        </ModalHeaderLayout>
      )}
    </Overlay>
  );
}

interface ModalHeaderLayoutProps {
  title?: string;
  /** false면 본문이 제목을 직접 그린다 */
  showTitle: boolean;
  titleId: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
}

function ModalHeaderLayout({ title, showTitle, titleId, eyebrow, onClose, children }: ModalHeaderLayoutProps) {
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow ? <p className="text-caption text-text-secondary">{eyebrow}</p> : null}
          {showTitle ? (
            <h2 id={titleId} className="text-h4 font-bold text-text-primary">
              {title}
            </h2>
          ) : null}
        </div>
        <OverlayCloseButton onClick={onClose} className="-mr-2 -mt-2" />
      </div>
      <div className="mt-4">{children}</div>
    </>
  );
}
