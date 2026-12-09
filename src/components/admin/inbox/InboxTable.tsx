import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyRow, StatusBadge, TableCard, Td, Th, formatAgo } from "@/components/admin/primitives";
import { cn } from "@/components/ui/cn";
import type { InboxRow } from "@/lib/admin/queries";
import type { InboxKind } from "@/lib/admin/types";
import { categoryLabel, INBOX_CONFIGS, sourceLabel, statusLabel, statusTone } from "./config";
import { excerpt, isSitePath } from "./lessonFile";

export interface InboxTableProps {
  readonly kind: InboxKind;
  readonly rows: readonly InboxRow[];
  readonly selectedId: number | null;
  readonly nowMs: number;
  readonly hrefForRow: (id: number) => string;
}

function PathCell({ path }: { path: string }): ReactNode {
  if (!isSitePath(path)) return <span className="break-all">{path || "-"}</span>;
  return (
    <Link
      href={path}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all text-accent hover:text-accent-strong"
    >
      {path}
    </Link>
  );
}

function SummaryCell({ row, href, selected }: { row: InboxRow; href: string; selected: boolean }): ReactNode {
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      className="line-clamp-2 min-w-[160px] break-words font-medium text-text-primary hover:text-accent-strong"
    >
      {excerpt(row.summary) || "(내용 없음)"}
    </Link>
  );
}

/** 종류마다 열이 다르다. 문의 목록에는 이메일을 싣지 않는다(row.detail.replyEmail을 읽지 않음). */
function cellsFor(kind: InboxKind, row: InboxRow, summary: ReactNode, ago: string): readonly ReactNode[] {
  const status = <StatusBadge tone={statusTone(row.status)}>{statusLabel(kind, row.status)}</StatusBadge>;
  if (kind === "error_report") {
    return [
      <PathCell key="p" path={row.detail.path ?? ""} />,
      categoryLabel(kind, row.detail.category ?? ""),
      row.detail.lastVerified || "-",
      summary,
      ago,
      status,
    ];
  }
  if (kind === "course_request") {
    return [summary, row.detail.tools || "-", sourceLabel(row.detail.source ?? ""), ago, status];
  }
  return [categoryLabel(kind, row.detail.category ?? ""), summary, ago, status];
}

export function InboxTable({ kind, rows, selectedId, nowMs, hrefForRow }: InboxTableProps) {
  const config = INBOX_CONFIGS[kind];
  return (
    <TableCard caption={`${config.title} 목록`}>
      <thead>
        <tr>
          {config.headers.map((h) => (
            <Th key={h}>{h}</Th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={config.headers.length}>이 상태의 항목이 없어요.</EmptyRow>
        ) : (
          rows.map((row) => {
            const selected = row.id === selectedId;
            const summary = <SummaryCell row={row} href={hrefForRow(row.id)} selected={selected} />;
            const cells = cellsFor(kind, row, summary, formatAgo(row.createdAt, nowMs));
            return (
              <tr key={row.id} className={cn(selected && "bg-accent-weak")}>
                {cells.map((cell, i) => (
                  <Td key={config.headers[i]}>{cell}</Td>
                ))}
              </tr>
            );
          })
        )}
      </tbody>
    </TableCard>
  );
}
