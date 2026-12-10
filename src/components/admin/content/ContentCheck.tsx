"use client";

import { useState, useTransition } from "react";
import { PageHeader, TableCard, Td, Th, EmptyRow } from "@/components/admin/primitives";
import { Badge } from "@/components/ui/Badge";
import { chipClass } from "@/components/admin/settings/SettingsForm";
import { cn } from "@/components/ui/cn";
import { checkContentLinksAction } from "@/lib/admin/actions/content-check";
import { buildIssues, ISSUE_LABEL, type ContentPage, type IssueKind } from "@/lib/admin/content-check-model";
import type { LinkReport } from "@/lib/admin/link-check";
import { ageInDays } from "@/lib/content/facts.age";

const BADGE = { stale: "bg-warning-weak text-warning-strong", link: "bg-error-weak text-error-strong", shot: "bg-accent-weak text-accent-strong" } as const;
const FILTERS = ["all", "stale", "link", "shot"] as const;

function Card({ label, value, hint, alert }: { label: string; value: string; hint: string; alert?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-1 rounded-card border border-border-default p-5", alert ? "bg-warning-weak" : "bg-bg-card")}>
      <p className="text-caption text-text-secondary">{label}</p>
      <p className={cn("text-h2 font-bold", alert ? "text-warning-strong" : "text-text-primary")}>{value}</p>
      <p className="text-caption text-text-secondary">{hint}</p>
    </div>
  );
}

export function ContentCheck({
  pages,
  reports,
  nowMs,
}: {
  pages: readonly ContentPage[];
  /** null이면 제보 수를 불러오지 못한 것 */
  reports: Readonly<Record<string, number>> | null;
  nowMs: number;
}) {
  const [filter, setFilter] = useState<IssueKind | "all">("all");
  const [links, setLinks] = useState<LinkReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const issues = buildIssues(pages, new Set(links?.broken ?? []), nowMs);
  const count = (kind: IssueKind) => issues.filter((i) => i.kind === kind).length;
  const shown = filter === "all" ? issues : issues.filter((i) => i.kind === filter);
  const openReports = reports && [...new Set(issues.map((i) => i.page.path))].reduce((sum, p) => sum + (reports[p] ?? 0), 0);

  function recheck(): void {
    setError(null);
    startTransition(async () => {
      const result = await checkContentLinksAction();
      if (result.ok) setLinks(result.report);
      else setError(result.message);
    });
  }

  return (
    <>
      <PageHeader
        title="콘텐츠 점검"
        description="강의·가이드·프롬프트의 오래된 내용, 깨진 링크, 빠진 화면을 한눈에 봐요."
        actions={
          <button type="button" disabled={pending} onClick={recheck} className="min-h-11 rounded-button border border-border-strong bg-bg-card px-4 text-body-sm font-bold disabled:opacity-60">
            {pending ? "링크 검사 중…" : "다시 검사"}
          </button>
        }
      />
      {error ? (
        <p role="alert" className="text-body-sm text-error-strong">
          {error}
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="오래된 확인일" value={String(count("stale"))} hint="90일 넘게 확인 안 한 페이지" alert={count("stale") > 0} />
        <Card
          label="깨진 링크"
          value={links ? String(count("link")) : "—"}
          hint={links ? `링크 ${links.checked}개 검사 · 확인 못 함 ${links.unknown}개` : "'다시 검사'를 누르면 확인해요"}
          alert={count("link") > 0}
        />
        <Card label="빠진 스크린샷" value={String(count("shot"))} hint="원고에 캡처 메모가 남은 곳" />
        <Card label="미해결 오류 제보" value={openReports === null ? "—" : String(openReports)} hint="이 페이지들에 연결된 제보" />
      </div>
      <div role="group" aria-label="문제 종류" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} className={chipClass(filter === f)} onClick={() => setFilter(f)}>
            {f === "all" ? "전체" : f === "link" ? "깨진 링크" : f === "shot" ? "빠진 스크린샷" : ISSUE_LABEL.stale}
          </button>
        ))}
      </div>
      <TableCard caption="점검이 필요한 페이지">
        <thead>
          <tr>
            <Th>페이지</Th>
            <Th>문제</Th>
            <Th>마지막 확인일</Th>
            <Th>연결된 제보</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {shown.length === 0 ? <EmptyRow colSpan={5}>점검할 페이지가 없어요.</EmptyRow> : null}
          {shown.map(({ kind, page, detail }) => (
            <tr key={`${kind}:${page.path}`}>
              <Td>
                <span className="block font-medium text-text-primary">{page.path}</span>
                <span className="block max-w-md break-words text-caption text-text-tertiary">{kind === "stale" ? page.source : detail}</span>
              </Td>
              <Td>
                <Badge className={BADGE[kind]}>{ISSUE_LABEL[kind]}</Badge>
              </Td>
              <Td className="whitespace-nowrap">
                {page.lastVerified}
                {kind === "stale" ? ` (${ageInDays(page.lastVerified, nowMs)}일 전)` : ""}
              </Td>
              <Td className="whitespace-nowrap">{reports?.[page.path] ? `오류 제보 ${reports[page.path]}건` : "—"}</Td>
              <Td>
                <a href={page.path} target="_blank" rel="noreferrer" aria-label={`${page.path} 열기`} className="inline-flex min-h-9 items-center rounded-button border border-border-strong px-3 text-caption font-bold text-text-primary">
                  열기
                </a>
              </Td>
            </tr>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}
