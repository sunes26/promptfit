import Link from "next/link";
import { io } from "next/cache";
import { PageHeader, currentTimeMs } from "@/components/admin/primitives";
import { RefreshButton } from "@/components/admin/dashboard/RefreshButton";
import { RecentActionsPanel, SystemStatusPanel } from "@/components/admin/dashboard/SidePanels";
import { StatCards } from "@/components/admin/dashboard/StatCards";
import { ga4Line, koreanDateLabel, newsLine, primaryCards, secondaryCards } from "@/components/admin/dashboard/dashboard-model";
import { ReportTable } from "@/components/admin/reports/ReportTable";
import { requireStaff } from "@/lib/admin/guard";
import {
  getDashboardStats,
  getRecentActions,
  getReportTabCounts,
  getSidebarCounts,
  listReportTargets,
} from "@/lib/admin/queries";
import { getLatestWeek } from "@/lib/news";
import { reportError } from "@/lib/monitoring";

export const instant = false;

const PENDING_ROWS = 5;

export default async function AdminHomePage() {
  const ctx = await requireStaff();
  await io();
  const nowMs = currentTimeMs();

  const [counts, stats, tabs, pending, recent] = await Promise.all([
    getSidebarCounts(ctx.supabase),
    getDashboardStats(ctx.supabase),
    getReportTabCounts(ctx.supabase),
    listReportTargets(ctx.supabase, "open", "", 1),
    getRecentActions(ctx.supabase, 5),
  ]).catch((error: unknown) => {
    reportError(error, { where: "admin/dashboard" });
    return null;
  }) ?? [null, null, null, null, null];

  const week = getLatestWeek();
  const status = [
    { label: "Supabase 연결", value: stats ? "정상" : "오류", tone: stats ? ("success" as const) : ("danger" as const) },
    newsLine(week?.publishedAt ?? null, week?.slug ?? null, nowMs),
    ga4Line(process.env.NEXT_PUBLIC_GA_ID),
  ];

  return (
    <>
      <PageHeader
        title="대시보드"
        description={`오늘(${koreanDateLabel(nowMs)}) 기준으로 처리할 일과 사이트 상태를 모았어요.`}
        actions={<RefreshButton />}
      />
      {!counts || !stats || !tabs || !pending || !recent ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          대시보드를 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.
        </p>
      ) : (
        <>
          <StatCards label="처리할 일" cards={primaryCards(counts, stats, tabs.auto)} />
          <StatCards label="오늘 현황" cards={secondaryCards(stats)} />
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
            <section className="flex min-w-0 flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-h3 font-bold text-text-primary">처리 대기 중인 신고</h2>
                <Link href="/admin/reports" className="text-caption text-text-secondary hover:text-text-primary">
                  전체 보기
                </Link>
              </div>
              <ReportTable rows={pending.rows.slice(0, PENDING_ROWS)} view="open" page={1} selectedKey={null} nowMs={nowMs} query="" />
            </section>
            <div className="flex flex-col gap-5">
              <SystemStatusPanel lines={status} />
              <RecentActionsPanel rows={recent} />
            </div>
          </div>
        </>
      )}
    </>
  );
}
