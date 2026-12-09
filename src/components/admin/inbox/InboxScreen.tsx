import { io } from "next/cache";
import { AdminPagination, buildHref, currentTimeMs, FilterChips, PageHeader } from "@/components/admin/primitives";
import { listInbox, type InboxRow, type Paged } from "@/lib/admin/queries";
import type { AdminContext } from "@/lib/admin/guard";
import { parsePage, pickOne } from "@/lib/admin/schemas";
import type { InboxKind } from "@/lib/admin/types";
import { reportError } from "@/lib/monitoring";
import { ALL_STATUS, DEFAULT_STATUS, INBOX_CONFIGS } from "./config";
import { InboxDetail } from "./InboxDetail";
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

async function load(
  ctx: AdminContext,
  kind: InboxKind,
  status: string,
  page: number,
): Promise<Paged<InboxRow> | null> {
  try {
    return await listInbox(ctx.supabase, kind, status === ALL_STATUS ? null : status, page);
  } catch (error) {
    reportError(error, { where: `admin/inbox/${kind}` });
    return null;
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

  await io();
  const nowMs = currentTimeMs();
  const data = await load(ctx, kind, status, page);

  const query = (extra: { page?: number; id?: number }) => ({
    status: status === DEFAULT_STATUS ? undefined : status,
    page: extra.page && extra.page > 1 ? extra.page : undefined,
    id: extra.id,
  });
  const selected = data?.rows.find((r) => r.id === selectedId) ?? null;

  return (
    <>
      <PageHeader title={config.title} description={config.description} />
      <FilterChips
        ariaLabel={`${config.title} 상태`}
        current={status}
        options={[{ value: ALL_STATUS, label: "전체" }, ...config.statuses]}
        hrefFor={(value) => buildHref(config.basePath, { status: value === DEFAULT_STATUS ? undefined : value })}
      />
      {data === null ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          {INBOX_LOAD_ERROR}
        </p>
      ) : (
        <>
          <div className={selected ? "grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]" : ""}>
            <InboxTable
              kind={kind}
              rows={data.rows}
              selectedId={selected?.id ?? null}
              nowMs={nowMs}
              hrefForRow={(id) => buildHref(config.basePath, query({ page, id }))}
            />
            {selected ? (
              <InboxDetail kind={kind} row={selected} closeHref={buildHref(config.basePath, query({ page }))} />
            ) : null}
          </div>
          <AdminPagination
            page={data.page}
            pageCount={data.pageCount}
            hrefFor={(p) => buildHref(config.basePath, query({ page: p }))}
          />
        </>
      )}
    </>
  );
}
