import type { InboxSummary } from "@/lib/admin/queries";
import { barPercent, statusCount } from "./inbox-model";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-card border border-border-default bg-bg-card">
      <h2 className="border-b border-border-default px-5 py-4 text-h4 font-bold text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

/** 강의 요청 오른쪽 칼럼: 도구별 요청 수(최근 30일) + 처리 현황. */
export function CourseRequestPanels({ summary }: { summary: InboxSummary }) {
  const max = summary.tools.reduce((m, t) => Math.max(m, t.n), 0);
  const rows: readonly { label: string; value: number }[] = [
    { label: "새 요청", value: statusCount(summary.counts, "new") },
    { label: "계획 중", value: statusCount(summary.counts, "planned") },
    { label: "이번 달 완료", value: summary.doneThisMonth },
    { label: "반려", value: statusCount(summary.counts, "rejected") },
  ];
  return (
    <div className="flex flex-col gap-5">
      <Panel title="도구별 요청 수 (최근 30일)">
        {summary.tools.length === 0 ? (
          <p className="px-5 py-8 text-center text-body-sm text-text-secondary">최근 30일 요청이 없어요</p>
        ) : (
          <ul className="flex flex-col gap-4 p-5">
            {summary.tools.map((t) => (
              <li key={t.tool} className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between text-body-sm">
                  <span className="font-medium text-text-primary">{t.tool}</span>
                  <span className="text-text-secondary">{t.n}건</span>
                </span>
                <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-bg-surface">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${barPercent(t.n, max)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="처리 현황">
        <dl className="flex flex-col">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between px-5 py-3 text-body-sm">
              <dt className="text-text-secondary">{r.label}</dt>
              <dd className="font-bold text-text-primary">{r.value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}
