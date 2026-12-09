import { io } from "next/cache";
import type { ReactNode } from "react";
import { AdminPagination, buildHref, currentTimeMs, PageHeader } from "@/components/admin/primitives";
import { BOARD_PATH, BoardFilters } from "@/components/admin/board/BoardFilters";
import { CommentsTable } from "@/components/admin/board/CommentsTable";
import { PostsTable } from "@/components/admin/board/PostsTable";
import {
  parseBoardAdminQuery,
  queryParams,
  toRpcStatus,
  type BoardAdminQuery,
  type RawSearchParams,
} from "@/components/admin/board/params";
import { requireStaff, type AdminContext } from "@/lib/admin/guard";
import { listComments, listPosts, PAGE_SIZE, type Paged } from "@/lib/admin/queries";
import { reportError } from "@/lib/monitoring";

export const instant = false;

interface AdminBoardPageProps {
  searchParams: Promise<RawSearchParams>;
}

const LOAD_ERROR = "목록을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.";

function rangeLabel(paged: Paged<unknown>): string {
  if (paged.total === 0) return "0개";
  const from = (paged.page - 1) * PAGE_SIZE + 1;
  const to = from + paged.rows.length - 1;
  return `${from}–${to} / ${paged.total}개`;
}

interface Loaded {
  readonly paged: Paged<unknown>;
  readonly table: ReactNode;
}

async function load(ctx: AdminContext, query: BoardAdminQuery, nowMs: number): Promise<Loaded> {
  const common = { status: toRpcStatus(query.status), query: query.q, reportedOnly: query.reported, page: query.page };
  if (query.tab === "comment") {
    const paged = await listComments(ctx.supabase, common);
    return { paged, table: <CommentsTable rows={paged.rows} nowMs={nowMs} /> };
  }
  const category = query.category === "all" ? null : query.category;
  const paged = await listPosts(ctx.supabase, { ...common, category });
  return { paged, table: <PostsTable rows={paged.rows} nowMs={nowMs} /> };
}

async function renderList(ctx: AdminContext, query: BoardAdminQuery) {
  await io();
  const { paged, table } = await load(ctx, query, currentTimeMs());
  const hrefFor = (page: number) => buildHref(BOARD_PATH, queryParams({ ...query, page }));
  return (
    <>
      {table}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-caption text-text-secondary">{rangeLabel(paged)}</p>
        <AdminPagination page={paged.page} pageCount={paged.pageCount} hrefFor={hrefFor} />
      </div>
    </>
  );
}

export default async function AdminBoardPage({ searchParams }: AdminBoardPageProps) {
  const ctx = await requireStaff();
  const query = parseBoardAdminQuery(await searchParams);
  let body: ReactNode;
  try {
    body = await renderList(ctx, query);
  } catch (error) {
    reportError(error, { where: "admin/board/page" });
    body = (
      <p role="alert" className="rounded-card border border-error/40 bg-error-weak p-5 text-body text-error-strong">
        {LOAD_ERROR}
      </p>
    );
  }
  return (
    <>
      <PageHeader title="게시판 관리" description="글과 댓글을 숨기고, 복구하고, 공지를 고정해요." />
      <BoardFilters query={query} />
      {body}
    </>
  );
}
