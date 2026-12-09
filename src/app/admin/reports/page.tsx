import { io } from "next/cache";
import { AdminPagination, FilterChips, PageHeader, buildHref, currentTimeMs } from "@/components/admin/primitives";
import { ReportDetailPanel } from "@/components/admin/reports/ReportDetailPanel";
import { ReportTable } from "@/components/admin/reports/ReportTable";
import { REPORT_VIEWS, parseTarget, targetKey, type ReportView } from "@/components/admin/reports/report-model";
import { requireStaff } from "@/lib/admin/guard";
import { getReportDetail, listReportTargets, type Paged, type ReportDetail, type ReportTargetRow } from "@/lib/admin/queries";
import { parsePage, pickOne } from "@/lib/admin/schemas";
import { reportError } from "@/lib/monitoring";

export const instant = false;

type RawSearchParams = Record<string, string | string[] | undefined>;

interface ReportsPageProps {
  searchParams: Promise<RawSearchParams>;
}

const VIEW_OPTIONS = [
  { value: "open", label: "처리 대기" },
  { value: "closed", label: "처리 완료" },
] as const;

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

export default async function AdminReportsPage({ searchParams }: ReportsPageProps) {
  const ctx = await requireStaff();
  const sp = await searchParams;
  const view: ReportView = pickOne(first(sp.view), REPORT_VIEWS, "open");
  const page = parsePage(first(sp.page));
  const target = parseTarget(first(sp.target));
  await io();
  const nowMs = currentTimeMs();

  let list: Paged<ReportTargetRow> | null = null;
  let detail: ReportDetail | null = null;
  let failed = false;
  try {
    [list, detail] = await Promise.all([
      listReportTargets(ctx.supabase, view, page),
      target ? getReportDetail(ctx.supabase, target.type, target.id) : Promise.resolve(null),
    ]);
  } catch (error: unknown) {
    reportError(error, { where: "admin/reports/page" });
    failed = true;
  }

  const hrefForView = (v: string) => buildHref("/admin/reports", { view: v === "open" ? undefined : v });
  const selectedKey = target ? targetKey(target) : null;
  const selectedRow = list?.rows.find((r) => targetKey({ type: r.targetType, id: r.targetId }) === selectedKey);

  return (
    <>
      <PageHeader title="신고 처리함" description="신고된 글과 댓글을 확인하고 처리해요." />
      <FilterChips options={VIEW_OPTIONS} current={view} hrefFor={hrefForView} ariaLabel="신고 상태 필터" />
      {failed || !list ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          신고 목록을 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.
        </p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            <ReportTable rows={list.rows} view={view} page={page} selectedKey={selectedKey} nowMs={nowMs} />
            <AdminPagination
              page={list.page}
              pageCount={list.pageCount}
              hrefFor={(p) => buildHref("/admin/reports", { view: view === "open" ? undefined : view, page: p > 1 ? p : undefined })}
            />
          </div>
          {detail ? (
            <ReportDetailPanel detail={detail} autoHidden={selectedRow?.autoHidden ?? false} nowMs={nowMs} />
          ) : (
            <p className="rounded-card border border-border-default bg-bg-card p-6 text-body-sm text-text-secondary">
              {target ? "대상을 찾을 수 없어요. 이미 삭제됐을 수 있어요." : "목록에서 신고를 선택하면 자세한 내용이 보여요."}
            </p>
          )}
        </div>
      )}
    </>
  );
}
