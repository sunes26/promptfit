import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

export interface PaginationProps {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
  ariaLabel?: string;
}

type PageSlot = number | "gap-start" | "gap-end";

function buildSlots(page: number, total: number): PageSlot[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const start = Math.max(2, Math.min(page - 1, total - 4));
  const end = Math.min(total - 1, start + 2);
  const slots: PageSlot[] = [1];
  if (start > 2) slots.push("gap-start");
  for (let p = start; p <= end; p += 1) slots.push(p);
  if (end < total - 1) slots.push("gap-end");
  slots.push(total);
  return slots;
}

const cell = "grid size-11 place-items-center rounded-button text-body-sm font-medium transition-colors";

export function Pagination({ page, totalPages, hrefFor, ariaLabel = "페이지 이동" }: PaginationProps) {
  if (totalPages <= 1) return null;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;
  return (
    <nav aria-label={ariaLabel}>
      <ul className="flex items-center gap-1">
        <li>
          {hasPrev ? (
            <Link href={hrefFor(page - 1)} aria-label="이전 페이지" className={clsx(cell, "text-text-secondary hover:bg-bg-surface")}>
              <ChevronLeft aria-hidden="true" strokeWidth={1.75} className="size-5" />
            </Link>
          ) : (
            <span aria-hidden="true" className={clsx(cell, "text-border-strong")}>
              <ChevronLeft strokeWidth={1.75} className="size-5" />
            </span>
          )}
        </li>
        {buildSlots(page, totalPages).map((slot) => (
          <li key={slot}>
            {typeof slot === "string" ? (
              <span aria-hidden="true" className={clsx(cell, "text-text-tertiary")}>
                …
              </span>
            ) : (
              <Link
                href={hrefFor(slot)}
                aria-label={`${slot}페이지`}
                aria-current={slot === page ? "page" : undefined}
                className={clsx(
                  cell,
                  slot === page
                    ? "bg-bg-inverse font-bold text-text-inverse"
                    : "text-text-secondary hover:bg-bg-surface",
                )}
              >
                {slot}
              </Link>
            )}
          </li>
        ))}
        <li>
          {hasNext ? (
            <Link href={hrefFor(page + 1)} aria-label="다음 페이지" className={clsx(cell, "text-text-secondary hover:bg-bg-surface")}>
              <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5" />
            </Link>
          ) : (
            <span aria-hidden="true" className={clsx(cell, "text-border-strong")}>
              <ChevronRight strokeWidth={1.75} className="size-5" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
