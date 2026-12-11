"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export const TOAST_DURATION_MS = 2500;
/** 링크가 붙은 알림은 누를 시간을 더 준다. */
export const TOAST_ACTION_DURATION_MS = 4000;

export interface ToastOptions {
  /** 메시지 줄 뒤에 붙는 밑줄 링크(예: "보러 가기") */
  action?: { label: string; href: string };
  /** 둘째 줄 작은 회색 글씨 */
  detail?: string;
  /** 기본은 2.5초(링크가 있으면 4초) */
  durationMs?: number;
}

export interface ToastApi {
  /** 아래 가운데에 짧은 알림을 보여준다(예: "복사됨"). 2.5초 뒤 사라진다. */
  show: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

interface ToastState {
  id: number;
  message: string;
  options?: ToastOptions;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | null>(null);
  const counter = useRef(0);
  // 멈췄다가 이어갈 수 있게 남은 시간과 타이머를 시작한 때를 들고 있는다.
  const remaining = useRef(0);
  const startedAt = useRef(0);
  const visible = useRef(false);

  const arm = useCallback((ms: number) => {
    remaining.current = ms;
    startedAt.current = Date.now();
    timer.current = window.setTimeout(() => {
      visible.current = false;
      setToast(null);
      timer.current = null;
    }, ms);
  }, []);

  const show = useCallback(
    (message: string, options?: ToastOptions) => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      counter.current += 1;
      visible.current = true;
      setToast({ id: counter.current, message, options });
      const fallback = options?.action ? TOAST_ACTION_DURATION_MS : TOAST_DURATION_MS;
      arm(options?.durationMs ?? fallback);
    },
    [arm],
  );

  /** 마우스를 올리거나 포커스가 있는 동안은 사라지지 않게 멈춘다. */
  const pause = useCallback(() => {
    if (timer.current === null) return;
    window.clearTimeout(timer.current);
    timer.current = null;
    remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
  }, []);

  const resume = useCallback(() => {
    if (timer.current !== null || !visible.current) return;
    arm(remaining.current);
  }, [arm]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const api = useMemo<ToastApi>(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[84px] z-[60] flex justify-center px-4 md:bottom-8"
      >
        {toast ? <ToastBubble key={toast.id} toast={toast} onHold={pause} onRelease={resume} /> : null}
      </div>
    </ToastContext.Provider>
  );
}

/** 링크·둘째 줄이 없으면 예전 모양(한 줄 알약) 그대로 그린다. */
function ToastBubble({ toast, onHold, onRelease }: { toast: ToastState; onHold: () => void; onRelease: () => void }) {
  const { action, detail } = toast.options ?? {};
  const hold = { onMouseEnter: onHold, onMouseLeave: onRelease, onFocus: onHold, onBlur: onRelease };
  if (!action && !detail) {
    return (
      <p
        {...hold}
        className="pointer-events-auto rounded-button bg-bg-inverse px-5 py-3 text-caption font-medium text-text-inverse shadow-popover"
      >
        {toast.message}
      </p>
    );
  }
  return (
    <div {...hold} className="pointer-events-auto flex flex-col gap-0.5 rounded-button bg-bg-inverse px-5 py-3 shadow-popover">
      <p className="text-caption font-medium text-text-inverse">
        {toast.message}
        {action ? (
          <>
            <span aria-hidden="true"> · </span>
            <Link
              href={action.href}
              prefetch={false}
              className="pointer-events-auto font-semibold text-accent-weak underline underline-offset-2"
            >
              {action.label}
            </Link>
          </>
        ) : null}
      </p>
      {detail ? <p className="text-label text-text-disabled">{detail}</p> : null}
    </div>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast는 ToastProvider 안에서만 쓸 수 있어요.");
  return ctx;
}
