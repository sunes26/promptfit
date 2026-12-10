import Link from "next/link";
import { Fragment } from "react";

export interface BreadcrumbItem {
  label: string;
  /** 마지막(현재) 항목은 생략 가능 */
  href?: string;
}

export interface BreadcrumbProps {
  items: readonly BreadcrumbItem[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  const lastIndex = items.length - 1;
  return (
    <nav aria-label="경로" className="text-caption text-text-tertiary">
      <ol className="flex flex-wrap items-center gap-x-1.5">
        {items.map((item, index) => {
          const isLast = index === lastIndex;
          return (
            <Fragment key={`${item.label}-${index}`}>
              <li className="flex items-center">
                {isLast || !item.href ? (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={isLast ? "font-bold text-text-primary" : undefined}
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link href={item.href} className="relative inline-flex min-h-11 items-center transition-colors before:absolute before:inset-y-0 before:-inset-x-4 before:content-[''] hover:text-accent-strong">
                    {item.label}
                  </Link>
                )}
              </li>
              {isLast ? null : (
                <li aria-hidden="true" className="text-text-tertiary">
                  ›
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
