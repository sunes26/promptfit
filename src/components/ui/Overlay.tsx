"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import clsx from "clsx";
import { useBodyScrollLock } from "./useBodyScrollLock";
import { useFocusTrap } from "./useFocusTrap";
import { useRestoreFocus, type RestoreTarget } from "./useRestoreFocus";

export type OverlayPlacement = "center" | "left" | "right" | "bottom";

export interface OverlayProps {
  open: boolean;
  onClose: () => void;
  /** 제목 요소 id (aria-labelledby) */
  labelledBy: string;
  placement: OverlayPlacement;
  /** 패널 요소에 붙는 클래스 */
  panelClassName?: string;
  closeOnBackdrop?: boolean;
  /**
   * false면 뒤 화면을 어둡게 하지 않고 막지도 않는다(비모달). 뒤 화면을 스크롤·클릭할 수 있고,
   * 패널 바깥을 누르면 닫힌다. keepOpenSelector에 맞는 요소를 누를 때는 닫지 않는다.
   */
  dim?: boolean;
  keepOpenSelector?: string;
  /** 닫을 때 초점을 돌려줄 요소를 찾는 함수. 없거나 못 찾으면 열기 전에 초점이 있던 요소로 돌려준다 */
  restoreTarget?: RestoreTarget;
  children: ReactNode;
}

const EXIT_MS = 200;

const WRAPPER: Record<OverlayPlacement, string> = {
  center: "items-center justify-center p-4",
  left: "items-stretch justify-start",
  right: "items-stretch justify-end",
  bottom: "items-end justify-center",
};

const PANEL_HIDDEN: Record<OverlayPlacement, string> = {
  center: "translate-y-2 opacity-0",
  left: "-translate-x-full",
  right: "translate-x-full",
  bottom: "translate-y-full",
};

const PANEL_SHOWN: Record<OverlayPlacement, string> = {
  center: "translate-y-0 opacity-100",
  left: "translate-x-0",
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
  dim = true,
  keepOpenSelector,
  restoreTarget,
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

  // 열기 전 초점은 트랩·패널이 초점을 옮기기 전에 기억해야 하므로 먼저 부른다(모달·비모달 공통)
  useRestoreFocus(open, restoreTarget);
  useBodyScrollLock(open && dim);
  useFocusTrap(panelRef, open && mounted && dim);

  // 비모달: 열리면 패널로 초점을 옮기고, 패널·keepOpenSelector 바깥을 누르면 닫는다
  useEffect(() => {
    if (!open || dim || !visible) return;
    panelRef.current?.focus();
  }, [open, dim, visible]);

  useEffect(() => {
    if (!open || dim) return;
    function onPointerDown(event: PointerEvent): void {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (panelRef.current?.contains(target)) return;
      if (keepOpenSelector && target.closest(keepOpenSelector)) return;
      onClose();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, dim, keepOpenSelector, onClose]);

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

  // 닫힘 전환(EXIT_MS) 동안은 아직 DOM에 남아 있지만 닫힌 것으로 다룬다: inert로 초점·클릭을 막고
  // aria-hidden으로 접근성 트리에서 뺀다(스크린리더가 사라지는 dialog를 읽지 않게).
  const closing = !open;
  return createPortal(
    <div
      data-overlay-state={closing ? "closing" : "open"}
      inert={closing}
      aria-hidden={closing ? "true" : undefined}
      className={clsx("fixed inset-0 z-50 flex", WRAPPER[placement], (!dim || closing) && "pointer-events-none")}
    >
      {dim ? (
        <div
          aria-hidden="true"
          data-testid="overlay-backdrop"
          onClick={closeOnBackdrop ? onClose : undefined}
          className={clsx(
            "absolute inset-0 bg-bg-inverse/50 transition-opacity duration-200 ease-out",
            visible ? "opacity-100" : "opacity-0",
          )}
        />
      ) : null}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={dim ? "true" : undefined}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={clsx(
          "pointer-events-auto relative bg-bg-card text-text-primary outline-none transition duration-200 ease-out",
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
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-button px-2 text-caption text-text-secondary transition-colors hover:bg-bg-surface hover:text-text-primary",
        className,
      )}
    >
      <X size={18} strokeWidth={1.75} aria-hidden="true" />
      닫기
    </button>
  );
}
