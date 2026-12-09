import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge } from "../primitives";
import type { RecentAction } from "@/lib/admin/queries";
import { actionSummary, koreanClock, type StatusLine } from "./dashboard-model";

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-card border border-border-default bg-bg-card">
      <header className="flex items-center justify-between border-b border-border-default px-5 py-4">
        <h2 className="text-h4 font-bold text-text-primary">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

export function SystemStatusPanel({ lines }: { lines: readonly StatusLine[] }) {
  return (
    <Panel title="시스템 상태">
      <dl className="flex flex-col">
        {lines.map((l) => (
          <div key={l.label} className="flex items-center justify-between gap-3 px-5 py-3.5 text-body-sm">
            <dt className="text-text-secondary">{l.label}</dt>
            <dd>
              {l.tone === "neutral" && l.value.includes("·") ? (
                <span className="font-medium text-text-primary">{l.value}</span>
              ) : (
                <StatusBadge tone={l.tone}>{l.value}</StatusBadge>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

export function RecentActionsPanel({ rows }: { rows: readonly RecentAction[] }) {
  return (
    <Panel
      title="최근 처리 기록"
      action={
        <Link href="/admin/reports?view=resolved" className="text-caption text-text-secondary hover:text-text-primary">
          처리 완료 보기
        </Link>
      }
    >
      {rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-body-sm text-text-secondary">아직 처리 기록이 없어요</p>
      ) : (
        <ul className="flex flex-col">
          {rows.map((r, i) => (
            <li key={`${r.createdAt}-${i}`} className="flex items-center justify-between gap-3 px-5 py-3 text-body-sm">
              <span className="min-w-0 truncate text-text-primary">{actionSummary(r)}</span>
              <time dateTime={r.createdAt} className="shrink-0 text-caption text-text-tertiary">
                {koreanClock(r.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
