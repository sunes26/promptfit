"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { useVault } from "@/lib/vault/use-vault";

export const ME_TABS = [
  { href: "/me", label: "학습" },
  { href: "/me/prompts", label: "내 프롬프트" },
  { href: "/me/activity", label: "활동" },
  { href: "/me/settings", label: "설정" },
] as const;

/** 로그인하지 않은 사람에게 보이는 탭(활동·설정은 회원 전용). */
const GUEST_TAB_HREFS: readonly string[] = ["/me", "/me/prompts"];
const PROMPTS_HREF = "/me/prompts";

/** 현재 경로가 어느 탭인지. 끝의 슬래시는 무시한다. */
export function activeTabHref(pathname: string): (typeof ME_TABS)[number]["href"] {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return ME_TABS.find((t) => t.href !== "/me" && (path === t.href || path.startsWith(`${t.href}/`)))?.href ?? "/me";
}

/** 학습 · 내 프롬프트 N · 활동 · 설정 탭. 로그인하지 않았으면 학습·내 프롬프트만 보인다. */
export function MeTabs({ guest = false }: { guest?: boolean }) {
  const active = activeTabHref(usePathname());
  const vault = useVault();
  const tabs = guest ? ME_TABS.filter((t) => GUEST_TAB_HREFS.includes(t.href)) : ME_TABS;
  return (
    <nav aria-label="내 정보" className="border-b border-border-default">
      <ul className="flex">
        {tabs.map((tab) => {
          const current = tab.href === active;
          return (
            <li key={tab.href} className="flex-1 md:flex-none">
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "-mb-px flex min-h-12 items-center justify-center whitespace-nowrap border-b-[3px] px-1 text-caption md:px-6 md:text-body",
                  current
                    ? "border-accent font-bold text-text-primary"
                    : "border-transparent font-medium text-text-secondary hover:text-text-primary",
                )}
              >
                {tab.label}
                {tab.href === PROMPTS_HREF && vault.ready ? (
                  <>
                    {" "}
                    <span className="ml-1 font-bold text-accent">{vault.items.length}</span>
                  </>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
