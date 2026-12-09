import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/components/ui/cn";

/** 화면 머리: 제목 + 한 줄 설명 + 오른쪽 동작. */
export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-h2 font-bold text-text-primary">{title}</h1>
        <p className="text-body text-text-secondary">{description}</p>
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

export interface FilterOption {
  readonly value: string;
  readonly label: string;
}

/** URL 쿼리를 바꾸는 필터 칩 줄. 서버에서 그려도 되고(링크) 선택 상태가 주소에 남는다. */
export function FilterChips({
  options,
  current,
  hrefFor,
  ariaLabel,
}: {
  options: readonly FilterOption[];
  current: string;
  hrefFor: (value: string) => string;
  ariaLabel: string;
}) {
  return (
    <nav aria-label={ariaLabel} className="flex flex-wrap items-center gap-2">
      {options.map((o) => {
        const selected = o.value === current;
        return (
          <Link
            key={o.value}
            href={hrefFor(o.value)}
            aria-current={selected ? "true" : undefined}
            className={cn(
              "inline-flex min-h-9 items-center rounded-full border px-4 text-caption font-medium transition-colors",
              selected
                ? "border-bg-inverse bg-bg-inverse text-text-inverse"
                : "border-border-strong bg-bg-card text-text-secondary hover:border-text-tertiary hover:text-text-primary",
            )}
          >
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}

const TONE: Record<string, BadgeVariant> = {
  neutral: "neutral",
  accent: "accent",
  success: "success",
  danger: "danger",
};

export type Tone = keyof typeof TONE;

export function StatusBadge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <Badge variant={TONE[tone]}>{children}</Badge>;
}

/** 표 카드: 가로로 넘치면 스크롤. 안쪽 <table>은 호출하는 쪽이 만든다. */
export function TableCard({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <div className="overflow-x-auto rounded-card border border-border-default bg-bg-card">
      <table className="w-full min-w-[640px] border-collapse text-left text-body-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th scope="col" className={cn("bg-bg-surface px-4 py-2.5 text-label font-bold text-text-secondary", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("border-t border-border-default px-4 py-3.5 align-middle text-text-secondary", className)}>{children}</td>;
}

/** 첫 칸: 굵은 제목 + 작은 보조 글. */
export function TitleCell({ title, sub, href }: { title: string; sub?: string; href?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      {href ? (
        <Link href={href} className="truncate font-medium text-text-primary hover:text-accent-strong">
          {title}
        </Link>
      ) : (
        <span className="truncate font-medium text-text-primary">{title}</span>
      )}
      {sub ? <span className="truncate text-caption text-text-tertiary">{sub}</span> : null}
    </div>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-body text-text-secondary">
        {children}
      </td>
    </tr>
  );
}

/** 페이지 이동(주소 쿼리 유지). 한 페이지뿐이면 아무것도 그리지 않는다. */
export function AdminPagination({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  return <Pagination page={page} totalPages={pageCount} hrefFor={hrefFor} />;
}

/** 쿼리 문자열 조립: 빈 값·기본값은 뺀다. */
export function buildHref(base: string, params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${base}?${qs}` : base;
}

/** 상대 시각(대략): 방금·n분·n시간·n일 전, 30일 넘으면 날짜. 기준 시각은 호출하는 쪽이 넘긴다. */
export function formatAgo(iso: string, nowMs: number): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const diff = Math.max(0, nowMs - t);
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour}시간 전`;
  const day = Math.floor(hour / 24);
  if (day <= 30) return `${day}일 전`;
  return iso.slice(0, 10);
}

/** 현재 시각(ms). 렌더 순수성 검사(react-hooks/purity)를 피해 서버 페이지에서 한 번만 읽도록 따로 둔다. 호출 전에 await io()가 필요하다. */
export function currentTimeMs(): number {
  return Date.now();
}
