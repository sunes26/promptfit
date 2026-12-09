import { io } from "next/cache";
import Link from "next/link";
import { AuditSearch } from "@/components/admin/audit/AuditSearch";
import { AuditTable } from "@/components/admin/audit/AuditTable";
import { AUDIT_CATEGORIES, parseAuditCategory, parseAuditQuery } from "@/components/admin/audit/audit-model";
import { AdminPagination, FilterChips, PageHeader, buildHref } from "@/components/admin/primitives";
import { listAuditLogs } from "@/lib/admin/audit";
import { requireAdmin } from "@/lib/admin/guard";
import { parsePage } from "@/lib/admin/schemas";
import { reportError } from "@/lib/monitoring";

export const instant = false;

type RawSearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

export default async function AdminAuditLogPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const ctx = await requireAdmin();
  const sp = await searchParams;
  const category = parseAuditCategory(first(sp.category));
  const query = parseAuditQuery(first(sp.q));
  const page = parsePage(first(sp.page));
  await io();

  let list = null;
  try {
    list = await listAuditLogs(ctx.supabase, category, query, page);
  } catch (error: unknown) {
    reportError(error, { where: "admin/audit-log" });
  }

  const params = (extra: { category?: string; page?: number }) => ({
    category: (extra.category ?? category) === "all" ? undefined : (extra.category ?? category),
    q: query || undefined,
    page: extra.page && extra.page > 1 ? extra.page : undefined,
  });
  const exportHref = buildHref("/admin/audit-log/export", params({}));

  return (
    <>
      <PageHeader
        title="감사 로그"
        description="운영자가 한 모든 처리가 남아요. 수정·삭제는 할 수 없어요."
        actions={
          <Link
            href={exportHref}
            prefetch={false}
            className="inline-flex min-h-10 items-center rounded-button border border-border-strong bg-bg-card px-5 text-body-sm font-medium text-text-primary hover:bg-bg-surface"
          >
            CSV 내보내기
          </Link>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          ariaLabel="감사 로그 분류"
          options={AUDIT_CATEGORIES}
          current={category}
          hrefFor={(v) => buildHref("/admin/audit-log", { category: v === "all" ? undefined : v, q: query || undefined })}
        />
        <AuditSearch category={category} query={query} />
      </div>
      {list === null ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          기록을 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.
        </p>
      ) : (
        <>
          <AuditTable rows={list.rows} query={query} />
          <AdminPagination
            page={list.page}
            pageCount={list.pageCount}
            hrefFor={(p) => buildHref("/admin/audit-log", params({ page: p }))}
          />
        </>
      )}
    </>
  );
}
