"use client";

import { useId } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { IntentPrefetchLink } from "./IntentPrefetchLink";
import { shouldDeferPrefetch } from "./prefetch";

export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly badge?: string;
}

/** 배지가 있는 메뉴를 스크린리더에 풀어 읽어 주는 보조 설명 */
const BADGE_DESCRIPTION = "새 메뉴";

interface NavLinksProps {
  items: readonly NavItem[];
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
  className?: string;
}

export function isActivePath(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** 현재 경로를 받아 그리는 순수 부품. Suspense 대체 화면(pathname=null)으로도 쓴다. */
export function NavLinksView({
  items,
  orientation = "horizontal",
  onNavigate,
  className,
  pathname,
}: NavLinksProps & { pathname: string | null }) {
  const vertical = orientation === "vertical";
  const descriptionId = useId();

  return (
    <ul className={cn("flex", vertical ? "flex-col py-2" : "items-center gap-1 min-[1400px]:gap-2 2xl:gap-5", className)}>
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href} className={vertical ? undefined : "h-[76px]"}>
            <IntentPrefetchLink
              href={item.href}
              deferPrefetch={shouldDeferPrefetch(item.href)}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              aria-describedby={item.badge ? `${descriptionId}-${item.href}` : undefined}
              className={cn(
                "relative flex min-h-11 items-center whitespace-nowrap text-body-sm leading-none transition-colors",
                vertical ? "px-5 py-3" : "h-full px-2 min-[1400px]:px-3",
                active ? "font-bold text-accent-strong" : "font-medium text-text-primary hover:text-accent",
                active &&
                  (vertical
                    ? "bg-accent-weak"
                    : "after:absolute after:left-1/2 after:top-[calc(50%+14px)] after:h-[3px] after:w-5 after:-translate-x-1/2 after:rounded-[2px] after:bg-accent"),
              )}
            >
              {item.label}
              {item.badge ? (
                <span
                  aria-hidden="true"
                  className="ml-1.5 inline-flex items-center rounded-full bg-accent-badge px-1.5 py-[3px] text-[10px] font-bold leading-none tracking-[0.02em] text-accent"
                >
                  {item.badge}
                </span>
              ) : null}
            </IntentPrefetchLink>
            {item.badge ? (
              <span id={`${descriptionId}-${item.href}`} className="sr-only">
                {BADGE_DESCRIPTION}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * 현재 위치 표시가 있는 메뉴. usePathname은 빌드 때 모르는 경로에서 멈출 수 있으므로
 * 레이아웃에서는 <Suspense fallback={<NavLinksView pathname={null} />}> 안에 둔다.
 */
export function NavLinks(props: NavLinksProps) {
  const pathname = usePathname();
  return <NavLinksView {...props} pathname={pathname} />;
}
