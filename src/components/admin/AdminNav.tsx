"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";

export interface AdminNavItem {
  readonly href: string;
  readonly label: string;
  /** 미처리 건수. 0이면 뱃지를 그리지 않는다. */
  readonly count?: number;
}

export interface AdminNavGroup {
  readonly title: string;
  readonly items: readonly AdminNavItem[];
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** 사이드바 메뉴. 현재 경로에 맞춰 강조하므로 클라이언트 컴포넌트다. */
export function AdminNav({ groups }: { groups: readonly AdminNavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="관리자 메뉴" className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-1">
          <p className="px-3 text-label font-bold text-text-disabled">{group.title}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center justify-between gap-2 rounded-control px-3 text-body-sm font-medium transition-colors",
                      active
                        ? "bg-accent text-text-inverse"
                        : "text-text-inverse/80 hover:bg-text-inverse/10 hover:text-text-inverse",
                    )}
                  >
                    <span>{item.label}</span>
                    {item.count ? (
                      <span
                        className="inline-flex min-w-5 items-center justify-center rounded-full bg-error-strong px-1.5 py-0.5 text-label font-bold leading-none text-text-inverse"
                        aria-label={`미처리 ${item.count}건`}
                      >
                        {item.count > 99 ? "99+" : item.count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
