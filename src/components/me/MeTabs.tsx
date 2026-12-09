"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";

export const ME_TABS = [
  { href: "/me", label: "학습" },
  { href: "/me/activity", label: "활동" },
  { href: "/me/settings", label: "설정" },
] as const;

/** 현재 경로가 어느 탭인지. 끝의 슬래시는 무시한다. */
export function activeTabHref(pathname: string): (typeof ME_TABS)[number]["href"] {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return ME_TABS.find((t) => t.href !== "/me" && (path === t.href || path.startsWith(`${t.href}/`)))?.href ?? "/me";
}

/** 학습·활동·설정 탭. 로그인한 사람에게만 보인다. */
export function MeTabs() {
  const active = activeTabHref(usePathname());
  return (
    <nav aria-label="내 정보" className="border-b border-border-default">
      <ul className="flex">
        {ME_TABS.map((tab) => {
          const current = tab.href === active;
          return (
            <li key={tab.href} className="flex-1 md:flex-none">
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "-mb-px flex min-h-12 items-center justify-center border-b-[3px] px-5 text-body-sm md:px-6 md:text-body",
                  current
                    ? "border-accent font-bold text-text-primary"
                    : "border-transparent font-medium text-text-secondary hover:text-text-primary",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
