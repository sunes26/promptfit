import Link from "next/link";
import { io } from "next/cache";
import { AdminPagination, buildHref, currentTimeMs, FilterChips, PageHeader } from "@/components/admin/primitives";
import {
  getInboxSummary,
  listErrorReportGroups,
  listInbox,
  type ErrorReportGroup,
  type InboxRow,
  type InboxSummary,
  type Paged,
} from "@/lib/admin/queries";
import type { AdminContext } from "@/lib/admin/guard";
import { parsePage, pickOne } from "@/lib/admin/schemas";
import type { InboxKind } from "@/lib/admin/types";
import { reportError } from "@/lib/monitoring";
import { ALL_STATUS, DEFAULT_STATUS, INBOX_CONFIGS } from "./config";
import { CourseRequestPanels } from "./CourseRequestPanels";
import { ErrorReportGroupTable } from "./ErrorReportGroupTable";
import { InboxDetail } from "./InboxDetail";
import { InboxSearch } from "./InboxSearch";
import { parseInboxQuery, statusCount, supportsSearch, totalCount } from "./inbox-model";
import { InboxTable } from "./InboxTable";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export const INBOX_LOAD_ERROR = "목록을 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseId(value: string | undefined): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

interface LoadedInbox {
  readonly list: Paged<InboxRow> | null;
  readonly groups: Paged<ErrorReportGroup> | null;
  readonly summary: InboxSummary | null;
  readonly failed: boolean;
}

async function load(
  ctx: AdminContext,
  kind: InboxKind,
  status: string,
  page: number,
  search: string,
  exactPath: string,
  grouped: boolean,
): Promise<LoadedInbox> {
  const dbStatus = status === ALL_STATUS ? null : status;
  try {
    const [list, groups, summary] = await Promise.all([
      grouped ? Promise.resolve(null) : listInbox(ctx.supabase, kind, dbStatus, page, search, exactPath),
      grouped ? listErrorReportGroups(ctx.supabase, dbStatus, search, page) : Promise.resolve(null),
      getInboxSummary(ctx.supabase, kind).catch((error: unknown) => {
        reportError(error, { where: `admin/inbox/${kind}/summary` });
        return null;
      }),
    ]);
    return { list, groups, summary, failed: false };
  } catch (error) {
    reportError(error, { where: `admin/inbox/${kind}` });
    return { list: null, groups: null, summary: null, failed: true };
  }
}

/** 세 수신함이 함께 쓰는 화면: 필터 칩 + 표 + 상세 패널 + 페이지 이동. */
export async function InboxScreen({
  ctx,
  kind,
  searchParams,
}: {
  ctx: AdminContext;
  kind: InboxKind;
  searchParams: RawSearchParams;
}) {
  const config = INBOX_CONFIGS[kind];
  const values = [ALL_STATUS, ...config.statuses.map((s) => s.value)];
  const status = pickOne(first(searchParams.status), values, DEFAULT_STATUS);
  const page = parsePage(first(searchParams.page));
  const selectedId = parseId(first(searchParams.id));
  const search = supportsSearch(kind) ? parseInboxQuery(first(searchParams.q)) : "";
  const exactPath = kind === "error_report" ? (first(searchParams.path) ?? "").slice(0, 200) : "";
  const grouped = kind === "error_report" && first(searchParams.group) === "page";

  await io();
  const nowMs = currentTimeMs();
  const { list: data, groups, summary, failed } = await load(ctx, kind, status, page, search, exactPath, grouped);

  const query = (extra: { page?: number; id?: number }) => ({
    status: status === DEFAULT_STATUS ? undefined : status,
    q: search || undefined,
    path: exactPath || undefined,
    group: grouped ? "page" : undefined,
    page: extra.page && extra.page > 1 ? extra.page : undefined,
    id: extra.id,
  });
  const selected = data?.rows.find((r) => r.id === selectedId) ?? null;

  const chipOptions = [{ value: ALL_STATUS, label: "전체" }, ...config.statuses].map((o) => {
    if (!summary) return o;
    const n = o.value === ALL_STATUS ? totalCount(summary.counts) : statusCount(summary.counts, o.value);
    // 처리가 끝난 칸의 건수는 소음이라, 새 건과 확인 중 건수만 칩에 붙인다.
    return o.value === DEFAULT_STATUS || o.value === "triaged" || o.value === "in_progress" || o.value === ALL_STATUS
      ? { ...o, label: `${o.label} ${n}` }
      : o;
  });
  const keep: Record<string, string> = {};
  if (status !== DEFAULT_STATUS) keep.status = status;
  if (grouped) keep.group = "page";
  const toggleHref = buildHref(config.basePath, {
    status: status === DEFAULT_STATUS ? undefined : status,
    q: search || undefined,
    group: grouped ? undefined : "page",
  });
  const toggle =
    kind === "error_report" ? (
      <Link
        href={toggleHref}
        className="inline-flex min-h-10 items-center rounded-button border border-border-strong bg-bg-card px-5 text-body-sm font-medium text-text-primary hover:bg-bg-surface"
      >
        {grouped ? "목록으로 보기" : "페이지별로 묶어 보기"}
      </Link>
    ) : undefined;
  const showPanels = kind === "course_request" && summary !== null && !selected;
  const sideColumn = selected
    ? <InboxDetail kind={kind} row={selected} closeHref={buildHref(config.basePath, query({ page }))} />
    : showPanels && summary
      ? <CourseRequestPanels summary={summary} />
      : null;

  return (
    <>
      <PageHeader title={config.title} description={config.description} actions={toggle} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips
          ariaLabel={`${config.title} 상태`}
          current={status}
          options={chipOptions}
          hrefFor={(value) =>
            buildHref(config.basePath, {
              status: value === DEFAULT_STATUS ? undefined : value,
              q: search || undefined,
              group: grouped ? "page" : undefined,
            })
          }
        />
        {supportsSearch(kind) ? <InboxSearch kind={kind} basePath={config.basePath} query={search} keep={keep} /> : null}
      </div>
      {failed || (data === null && groups === null) ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          {INBOX_LOAD_ERROR}
        </p>
      ) : groups ? (
        <>
          <ErrorReportGroupTable
            rows={groups.rows}
            nowMs={nowMs}
            hrefForPath={(path) =>
              buildHref(config.basePath, { status: status === DEFAULT_STATUS ? undefined : status, path })
            }
          />
          <AdminPagination page={groups.page} pageCount={groups.pageCount} hrefFor={(p) => buildHref(config.basePath, query({ page: p }))} />
        </>
      ) : data ? (
        <>
          <div className={sideColumn ? "grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]" : ""}>
            <InboxTable
              kind={kind}
              rows={data.rows}
              selectedId={selected?.id ?? null}
              nowMs={nowMs}
              hrefForRow={(id) => buildHref(config.basePath, query({ page, id }))}
            />
            {sideColumn}
          </div>
          <AdminPagination
            page={data.page}
            pageCount={data.pageCount}
            hrefFor={(p) => buildHref(config.basePath, query({ page: p }))}
          />
        </>
      ) : null}
    </>
  );
}
