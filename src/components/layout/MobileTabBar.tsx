"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, FileText, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { isActivePath } from "./NavLinks";

interface TabItem {
  readonly href: string;
  readonly label: string;
  readonly Icon: LucideIcon;
}

/** 모바일 4안 아래 탭(35:110). 허브 화면(코스·가이드·템플릿·내 학습 목록)에서만 보인다. */
export const TABS: readonly TabItem[] = [
  { href: "/courses", label: "코스", Icon: BookOpen },
  { href: "/guides", label: "가이드", Icon: Compass },
  { href: "/prompts", label: "템플릿", Icon: FileText },
  { href: "/me", label: "내 학습", Icon: UserRound },
];

/** 내 학습 안의 목록 화면(탭이 있는 곳)에서도 보인다. 보관함 상세(/me/prompts/[id])는 자체 아래 막대가 있어 숨긴다. */
const EXTRA_TAB_BAR_PATHS: readonly string[] = ["/me/prompts"];

/** 레슨·상세처럼 자체 아래 막대가 있거나 읽기에 집중하는 화면에서는 숨긴다. */
export function shouldShowTabBar(pathname: string | null): boolean {
  if (!pathname) return false;
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return TABS.some((tab) => tab.href === normalized) || EXTRA_TAB_BAR_PATHS.includes(normalized);
}

export function MobileTabBar() {
  const pathname = usePathname();
  if (!shouldShowTabBar(pathname)) return null;
  return (
    <>
      {/* 고정 막대가 푸터 끝을 가리지 않도록 같은 높이만큼 자리를 둔다 */}
      <div aria-hidden="true" className="h-[calc(66px+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="아래 탭"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border-default bg-bg-page pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="flex px-2 py-[10px]">
          {TABS.map(({ href, label, Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 flex-col items-center justify-center gap-1 rounded-button text-[0.6875rem] leading-none",
                    active ? "font-bold text-accent" : "font-medium text-text-tertiary hover:text-text-primary",
                  )}
                >
                  <Icon size={20} strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
