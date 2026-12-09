"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthSession } from "./AuthSession";
import { NavLinks, NavLinksView, type NavItem } from "./NavLinks";

interface MobileMenuProps {
  items: readonly NavItem[];
}

const ACCOUNT_LINKS = [
  { href: "/me", label: "내 학습 기록" },
  { href: "/me/activity", label: "내 활동" },
  { href: "/me/settings", label: "설정" },
] as const;

const ROW = "flex min-h-11 w-full items-center px-5 py-3 text-left text-body-sm font-medium leading-none text-text-primary hover:bg-bg-surface";

/** 모바일 메뉴 맨 위: 로그인 전엔 로그인·회원가입, 로그인 뒤엔 프로필과 내 메뉴(시안 M39·M37). */
function AccountSection({ onNavigate }: { onNavigate: () => void }) {
  const { member, logout } = useAuthSession();
  if (!member) {
    return (
      <div className="grid grid-cols-2 gap-3 border-b border-border-default px-5 py-4">
        <Button href="/login" variant="secondary" onClick={onNavigate}>
          로그인
        </Button>
        <Button href="/signup" variant="primary" onClick={onNavigate}>
          회원가입
        </Button>
      </div>
    );
  }
  return (
    <div className="border-b border-border-default py-2" aria-label="내 계정" role="group">
      <div className="flex items-center gap-3 px-5 py-3">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-accent-weak text-body-sm font-bold text-accent-strong">
          {Array.from(member.nickname)[0] ?? ""}
        </span>
        <div className="min-w-0">
          <p className="truncate text-body-sm font-bold text-text-primary">{member.nickname}</p>
          <p className="text-caption text-text-secondary">{member.isStaff ? "운영자" : "일반 회원"}</p>
        </div>
      </div>
      <ul>
        {ACCOUNT_LINKS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} onClick={onNavigate} className={ROW}>
              {item.label}
            </Link>
          </li>
        ))}
        {member.isStaff ? (
          <li>
            <Link href="/admin" onClick={onNavigate} className={ROW}>
              관리자 페이지
            </Link>
          </li>
        ) : null}
        <li>
          <button
            type="button"
            onClick={() => {
              onNavigate();
              void logout();
            }}
            className={ROW}
          >
            로그아웃
          </button>
        </li>
      </ul>
    </div>
  );
}

export function MobileMenu({ items }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex size-11 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-bg-surface"
      >
        {open ? <X size={22} strokeWidth={2} aria-hidden="true" /> : <Menu size={22} strokeWidth={2} aria-hidden="true" />}
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full rounded-b-panel border-b border-border-default bg-bg-page shadow-popover"
      >
        {/* 넓은 화면의 "주 메뉴" nav는 이때 display:none이라 같은 이름의 랜드마크가 겹치지 않는다. */}
        <AccountSection onNavigate={() => setOpen(false)} />
        <nav aria-label="주 메뉴">
          <Suspense fallback={<NavLinksView items={items} orientation="vertical" pathname={null} />}>
            <NavLinks items={items} orientation="vertical" onNavigate={() => setOpen(false)} />
          </Suspense>
        </nav>
      </div>
    </>
  );
}
