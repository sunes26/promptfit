"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

interface UserMenuProps {
  nickname: string;
  /** 운영자일 때만 "관리자 페이지"를 그린다(CSS 숨김이 아니라 조건부 렌더). */
  isStaff?: boolean;
  onLogout?: () => void;
}

const MENU_ITEMS = [
  { href: "/me", label: "내 학습 기록" },
  { href: "/me/activity", label: "내 활동" },
  { href: "/me/settings", label: "설정" },
] as const;

export function UserMenu({ nickname, isStaff = false, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // 메뉴 안(링크·로그아웃)에 초점이 있었다면 hidden이 되며 초점이 사라지므로 열기 버튼으로 돌려놓는다.
      if (rootRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      setOpen(false);
    }
    function onPointer(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-default py-1 pl-1 pr-3 text-caption font-medium text-text-primary transition-colors hover:bg-bg-surface"
      >
        <span aria-hidden="true" className="size-8 rounded-full bg-accent-weak" />
        <span>{nickname}</span>
        <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="absolute right-0 top-full z-40 mt-2 w-44 rounded-card border border-border-default bg-bg-card p-1 shadow-popover"
      >
        {MENU_ITEMS.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-control px-3 text-body-sm text-text-primary hover:bg-bg-surface"
            >
              {item.label}
            </Link>
          </li>
        ))}
        {isStaff ? (
          <li className="mt-1 border-t border-border-default pt-1">
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-control px-3 text-body-sm text-text-primary hover:bg-bg-surface"
            >
              관리자 페이지
            </Link>
          </li>
        ) : null}
        {onLogout ? (
          <li>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex min-h-11 w-full items-center rounded-control px-3 text-left text-body-sm text-text-primary hover:bg-bg-surface"
            >
              로그아웃
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
