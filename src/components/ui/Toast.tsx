"use client";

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

export interface ToastApi {
  /** 아래 가운데에 짧은 알림을 보여준다(예: "복사됨"). 2.5초 뒤 사라진다. */
  show: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

interface ToastState {
  id: number;
  message: string;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | null>(null);
  const counter = useRef(0);

  const show = useCallback((message: string) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    counter.current += 1;
    setToast({ id: counter.current, message });
    timer.current = window.setTimeout(() => {
      setToast(null);
      timer.current = null;
    }, TOAST_DURATION_MS);
  }, []);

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
        {toast ? (
          <p
            key={toast.id}
            className="rounded-control bg-bg-inverse px-4 py-2.5 text-caption font-medium text-text-inverse shadow-popover"
          >
            {toast.message}
          </p>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast는 ToastProvider 안에서만 쓸 수 있어요.");
  return ctx;
}
