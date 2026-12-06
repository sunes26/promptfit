import { ArrowUp } from "lucide-react";
import clsx from "clsx";

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface TocListProps {
  items: readonly TocItem[];
  activeId?: string;
  /** 0~100 */
  percent: number;
  topHref?: string;
}

export function TocList({ items, activeId, percent, topHref = "#top" }: TocListProps) {
  const value = Math.min(100, Math.max(0, Math.round(percent)));
  return (
    <nav aria-label="이 글의 목차" className="text-body-sm">
      <div className="flex items-baseline justify-between text-caption">
        <p className="font-bold text-text-primary">이 글의 목차</p>
        <p className="text-text-secondary">{value}% 읽음</p>
      </div>
      <div
        role="progressbar"
        aria-label="읽은 정도"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="mt-2 h-1 w-full overflow-hidden rounded-full bg-bg-surface-2"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
      </div>
      <ol className="mt-3 border-l border-border-default">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={active ? "location" : undefined}
                className={clsx(
                  "-ml-px flex min-h-11 items-center border-l-2 py-2 pr-2 leading-snug transition-colors",
                  item.level === 3 ? "pl-7" : "pl-4",
                  active
                    ? "border-accent font-bold text-accent"
                    : "border-border-default text-text-secondary hover:text-text-primary",
                )}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ol>
      <a
        href={topHref}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-caption text-text-secondary hover:text-text-primary"
      >
        <ArrowUp aria-hidden="true" strokeWidth={1.75} className="size-4" />
        맨 위로
      </a>
    </nav>
  );
}
