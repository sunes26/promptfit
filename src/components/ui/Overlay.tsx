"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import clsx from "clsx";
import { useBodyScrollLock } from "./useBodyScrollLock";
import { useFocusTrap } from "./useFocusTrap";

export type OverlayPlacement = "center" | "right" | "bottom";

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  /** 제목 요소 id (aria-labelledby) */
  labelledBy: string;
  placement: OverlayPlacement;
  /** 패널 요소에 붙는 클래스 */
  panelClassName?: string;
  closeOnBackdrop?: boolean;
  children: ReactNode;
}

const EXIT_MS = 200;

const WRAPPER: Record<OverlayPlacement, string> = {
  center: "items-center justify-center p-4",
  right: "items-stretch justify-end",
  bottom: "items-end justify-center",
};

const PANEL_HIDDEN: Record<OverlayPlacement, string> = {
  center: "translate-y-2 opacity-0",
  right: "translate-x-full",
  bottom: "translate-y-full",
};

const PANEL_SHOWN: Record<OverlayPlacement, string> = {
  center: "translate-y-0 opacity-100",
  right: "translate-x-0",
  bottom: "translate-y-0",
};

/** 포털·배경·ESC·포커스 트랩·스크롤 잠금·전환을 맡는 공통 부품. */
export function Overlay({
  open,
  onClose,
  labelledBy,
  placement,
  panelClassName,
  closeOnBackdrop = true,
  children,
}: OverlayProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // open 변화에 맞춘 즉시 상태는 렌더 중에 맞춘다(효과 안 동기 setState 금지).
  if (open && !mounted) setMounted(true);
  if (!open && visible) setVisible(false);

  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    const timer = window.setTimeout(() => setMounted(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useBodyScrollLock(open);
  useFocusTrap(panelRef, open && mounted);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className={clsx("fixed inset-0 z-50 flex", WRAPPER[placement])}>
      <div
        aria-hidden="true"
        data-testid="overlay-backdrop"
        onClick={closeOnBackdrop ? onClose : undefined}
        className={clsx(
          "absolute inset-0 bg-bg-inverse/50 transition-opacity duration-200 ease-out",
          visible ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={clsx(
          "relative bg-bg-card text-text-primary outline-none transition duration-200 ease-out",
          visible ? PANEL_SHOWN[placement] : PANEL_HIDDEN[placement],
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export interface OverlayCloseButtonProps {
  onClick: () => void;
  className?: string;
}

/** "닫기" 글자 + X 아이콘 (Figma 모달과 동일) */
export function OverlayCloseButton({ onClick, className }: OverlayCloseButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2 text-caption text-text-secondary hover:text-text-primary",
        className,
      )}
    >
      <X size={18} strokeWidth={1.75} aria-hidden="true" />
      닫기
    </button>
  );
}
