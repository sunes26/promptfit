import Link from "next/link";
import { Fragment } from "react";

export interface BreadcrumbItem {
  label: string;
  /** 마지막(현재) 항목은 생략 가능 */
  href?: string;
}

export interface BreadcrumbProps {
  items: readonly BreadcrumbItem[];
  /** 절대 주소(예: https://promptfit.kr). 주면 BreadcrumbList JSON-LD를 함께 출력한다. */
  baseUrl?: string;
}

function buildJsonLd(items: readonly BreadcrumbItem[], baseUrl: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: `${base}${item.href}` } : {}),
    })),
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function Breadcrumb({ items, baseUrl }: BreadcrumbProps) {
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
      {baseUrl ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: buildJsonLd(items, baseUrl) }}
        />
      ) : null}
    </nav>
  );
}
