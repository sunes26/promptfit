import "server-only";

import { reportError } from "@/lib/monitoring";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ContentStatus, InboxKind, ReportTargetType } from "./types";

export const PAGE_SIZE = 20;

export interface SidebarCounts {
  readonly reports: number;
  readonly errorReports: number;
  readonly courseRequests: number;
  readonly contact: number;
}

export interface ReportTargetRow {
  readonly targetType: ReportTargetType;
  readonly targetId: number;
  readonly reportCount: number;
  readonly privacyCount: number;
  readonly topReason: string;
  readonly firstReportedAt: string;
  readonly lastReportedAt: string;
  readonly hasOpen: boolean;
  readonly targetStatus: ContentStatus | null;
  readonly targetTitle: string | null;
  readonly targetExcerpt: string;
  readonly postId: number | null;
  readonly authorNickname: string | null;
  readonly autoHidden: boolean;
  /** 작성자가 직접 삭제한 건(운영자가 복구할 수 없다). */
  readonly authorDeleted: boolean;
}

export interface Paged<T> {
  readonly rows: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly pageCount: number;
}

export interface ReportDetail {
  readonly target: {
    readonly type: ReportTargetType;
    readonly id: number;
    readonly postId: number;
    readonly status: ContentStatus;
    readonly category: string | null;
    readonly title: string | null;
    readonly body: string;
    readonly promptBlock: string | null;
    readonly createdAt: string;
    readonly authorDeleted: boolean;
  };
  readonly author: {
    readonly nickname: string;
    readonly role: string;
    readonly joinedAt: string;
    readonly postCount: number;
    readonly commentCount: number;
    readonly sanctionCount: number;
  };
  readonly reports: readonly {
    readonly reason: string;
    readonly detail: string | null;
    readonly status: string;
    readonly createdAt: string;
  }[];
}

export interface PostRow {
  readonly id: number;
  readonly title: string;
  readonly category: string;
  readonly status: ContentStatus;
  readonly pinned: boolean;
  readonly authorNickname: string | null;
  readonly views: number;
  readonly likesCount: number;
  readonly commentCount: number;
  readonly openReportCount: number;
  readonly createdAt: string;
  readonly authorDeleted: boolean;
}

export interface CommentRow {
  readonly id: number;
  readonly postId: number;
  readonly bodyExcerpt: string;
  readonly status: ContentStatus;
  readonly authorNickname: string | null;
  readonly likesCount: number;
  readonly openReportCount: number;
  readonly createdAt: string;
  readonly authorDeleted: boolean;
}

type Row = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strOrNull = (v: unknown): string | null => (typeof v === "string" ? v : null);
const num = (v: unknown): number => (typeof v === "number" ? v : Number(v) || 0);
const bool = (v: unknown): boolean => v === true;
const asRows = (data: unknown): Row[] => (Array.isArray(data) ? (data as Row[]) : []);

function toPaged<T>(rows: readonly T[], total: number, page: number): Paged<T> {
  // 범위를 벗어난 쪽(마지막 항목을 처리한 직후 등)은 total도 0이므로, 이전 쪽으로 돌아갈 링크가 남도록 현재 쪽까지를 쪽 수로 둔다.
  const pageCount = rows.length === 0 && page > 1 ? page : Math.max(1, Math.ceil(total / PAGE_SIZE));
  return { rows, total, page, pageCount };
}

function totalOf(rows: Row[]): number {
  return rows.length > 0 ? num(rows[0].total_count) : 0;
}

export async function getSidebarCounts(supabase: SupabaseClient): Promise<SidebarCounts> {
  const { data, error } = await supabase.rpc("admin_sidebar_counts");
  if (error) reportError(error, { where: "admin/sidebarCounts" });
  if (error || typeof data !== "object" || data === null) {
    return { reports: 0, errorReports: 0, courseRequests: 0, contact: 0 };
  }
  const d = data as Row;
  return {
    reports: num(d.reports),
    errorReports: num(d.error_reports),
    courseRequests: num(d.course_requests),
    contact: num(d.contact),
  };
}

export async function listReportTargets(
  supabase: SupabaseClient,
  view: "open" | "auto" | "resolved" | "dismissed",
  query: string,
  page: number,
): Promise<Paged<ReportTargetRow>> {
  const { data, error } = await supabase.rpc("admin_list_report_targets", {
    p_view: view,
    p_query: query,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) throw error;
  const rows = asRows(data);
  return toPaged(
    rows.map((r) => ({
      targetType: r.target_type === "comment" ? "comment" : "post",
      targetId: num(r.target_id),
      reportCount: num(r.report_count),
      privacyCount: num(r.privacy_count),
      topReason: str(r.top_reason),
      firstReportedAt: str(r.first_reported_at),
      lastReportedAt: str(r.last_reported_at),
      hasOpen: bool(r.has_open),
      targetStatus: (strOrNull(r.target_status) as ContentStatus | null) ?? null,
      targetTitle: strOrNull(r.target_title),
      targetExcerpt: str(r.target_excerpt),
      postId: r.post_id === null || r.post_id === undefined ? null : num(r.post_id),
      authorNickname: strOrNull(r.author_nickname),
      autoHidden: bool(r.auto_hidden),
      authorDeleted: bool(r.author_deleted),
    })),
    totalOf(rows),
    page,
  );
}

export interface ReportTabCounts {
  readonly open: number;
  readonly auto: number;
  readonly resolved: number;
  readonly dismissed: number;
}

export async function getReportTabCounts(supabase: SupabaseClient): Promise<ReportTabCounts> {
  const { data, error } = await supabase.rpc("admin_report_tab_counts");
  if (error) reportError(error, { where: "admin/reportTabCounts" });
  const d = !error && typeof data === "object" && data !== null ? (data as Row) : {};
  return { open: num(d.open), auto: num(d.auto), resolved: num(d.resolved), dismissed: num(d.dismissed) };
}

export interface DashboardStats {
  readonly reportsToday: number;
  readonly contactOverdue: number;
  readonly errorsToday: number;
  readonly signupsToday: number;
  readonly signupsYesterday: number;
  readonly postsToday: number;
  readonly commentsToday: number;
  readonly reportedCommentsOpen: number;
  readonly activeBans: number;
  readonly bansEnding7d: number;
}

export async function getDashboardStats(supabase: SupabaseClient): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc("admin_dashboard_stats");
  if (error) throw error;
  const d = typeof data === "object" && data !== null ? (data as Row) : {};
  return {
    reportsToday: num(d.reports_today),
    contactOverdue: num(d.contact_overdue),
    errorsToday: num(d.errors_today),
    signupsToday: num(d.signups_today),
    signupsYesterday: num(d.signups_yesterday),
    postsToday: num(d.posts_today),
    commentsToday: num(d.comments_today),
    reportedCommentsOpen: num(d.reported_comments_open),
    activeBans: num(d.active_bans),
    bansEnding7d: num(d.bans_ending_7d),
  };
}

export interface RecentAction {
  readonly createdAt: string;
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly automatic: boolean;
}

export async function getRecentActions(supabase: SupabaseClient, limit: number): Promise<readonly RecentAction[]> {
  const { data, error } = await supabase.rpc("admin_recent_actions", { p_limit: limit });
  if (error) throw error;
  return asRows(data).map((r) => ({
    createdAt: str(r.created_at),
    action: str(r.action),
    targetType: str(r.target_type),
    targetId: str(r.target_id),
    automatic: bool(r.automatic),
  }));
}

export async function getReportDetail(
  supabase: SupabaseClient,
  targetType: ReportTargetType,
  targetId: number,
): Promise<ReportDetail | null> {
  const { data, error } = await supabase.rpc("admin_report_detail", {
    p_target_type: targetType,
    p_target_id: targetId,
  });
  if (error || typeof data !== "object" || data === null) return null;
  const d = data as { target: Row; author: Row; reports: Row[] };
  return {
    target: {
      type: d.target.type === "comment" ? "comment" : "post",
      id: num(d.target.id),
      postId: num(d.target.post_id),
      status: str(d.target.status) as ContentStatus,
      category: strOrNull(d.target.category),
      title: strOrNull(d.target.title),
      body: str(d.target.body),
      promptBlock: strOrNull(d.target.prompt_block),
      createdAt: str(d.target.created_at),
      authorDeleted: bool(d.target.author_deleted),
    },
    author: {
      nickname: str(d.author.nickname),
      role: str(d.author.role),
      joinedAt: str(d.author.joined_at),
      postCount: num(d.author.post_count),
      commentCount: num(d.author.comment_count),
      sanctionCount: num(d.author.sanction_count),
    },
    reports: (d.reports ?? []).map((r) => ({
      reason: str(r.reason),
      detail: strOrNull(r.detail),
      status: str(r.status),
      createdAt: str(r.created_at),
    })),
  };
}

export interface PostFilters {
  readonly status: ContentStatus | null;
  readonly category: string | null;
  readonly query: string;
  readonly reportedOnly: boolean;
  readonly page: number;
}

export async function listPosts(supabase: SupabaseClient, f: PostFilters): Promise<Paged<PostRow>> {
  const { data, error } = await supabase.rpc("admin_list_posts", {
    p_status: f.status,
    p_category: f.category,
    p_query: f.query,
    p_reported_only: f.reportedOnly,
    p_limit: PAGE_SIZE,
    p_offset: (f.page - 1) * PAGE_SIZE,
  });
  if (error) throw error;
  const rows = asRows(data);
  return toPaged(
    rows.map((r) => ({
      id: num(r.id),
      title: str(r.title),
      category: str(r.category),
      status: str(r.status) as ContentStatus,
      pinned: bool(r.pinned),
      authorNickname: strOrNull(r.author_nickname),
      views: num(r.views),
      likesCount: num(r.likes_count),
      commentCount: num(r.comment_count),
      openReportCount: num(r.open_report_count),
      createdAt: str(r.created_at),
      authorDeleted: bool(r.author_deleted),
    })),
    totalOf(rows),
    f.page,
  );
}

export interface CommentFilters {
  readonly status: ContentStatus | null;
  readonly query: string;
  readonly reportedOnly: boolean;
  readonly page: number;
}

export async function listComments(supabase: SupabaseClient, f: CommentFilters): Promise<Paged<CommentRow>> {
  const { data, error } = await supabase.rpc("admin_list_comments", {
    p_status: f.status,
    p_query: f.query,
    p_reported_only: f.reportedOnly,
    p_limit: PAGE_SIZE,
    p_offset: (f.page - 1) * PAGE_SIZE,
  });
  if (error) throw error;
  const rows = asRows(data);
  return toPaged(
    rows.map((r) => ({
      id: num(r.id),
      postId: num(r.post_id),
      bodyExcerpt: str(r.body_excerpt),
      status: str(r.status) as ContentStatus,
      authorNickname: strOrNull(r.author_nickname),
      likesCount: num(r.likes_count),
      openReportCount: num(r.open_report_count),
      createdAt: str(r.created_at),
      authorDeleted: bool(r.author_deleted),
    })),
    totalOf(rows),
    f.page,
  );
}

/** 수신함 한 줄. 종류별 필드는 detail에 담고 공통 필드만 평평하게 둔다. */
export interface InboxRow {
  readonly id: number;
  readonly status: string;
  readonly adminNote: string | null;
  readonly createdAt: string;
  readonly handledAt: string | null;
  readonly summary: string;
  readonly detail: Readonly<Record<string, string>>;
}

const INBOX_TABLE: Record<InboxKind, string> = {
  error_report: "error_reports",
  course_request: "course_requests",
  contact: "contact_messages",
};

const INBOX_COLUMNS: Record<InboxKind, string> = {
  error_report: "id,status,admin_note,created_at,handled_at,path,last_verified,category,text",
  course_request: "id,status,admin_note,created_at,handled_at,text,tools,source",
  contact: "id,status,admin_note,created_at,handled_at,category,reply_email,body",
};

function toInboxRow(kind: InboxKind, r: Row): InboxRow {
  const base = {
    id: num(r.id),
    status: str(r.status),
    adminNote: strOrNull(r.admin_note),
    createdAt: str(r.created_at),
    handledAt: strOrNull(r.handled_at),
  };
  if (kind === "error_report") {
    return {
      ...base,
      summary: str(r.text),
      detail: { path: str(r.path), lastVerified: str(r.last_verified), category: str(r.category) },
    };
  }
  if (kind === "course_request") {
    const tools = Array.isArray(r.tools) ? (r.tools as unknown[]).map(String).join(", ") : "";
    return { ...base, summary: str(r.text), detail: { tools, source: str(r.source) } };
  }
  return {
    ...base,
    summary: str(r.body),
    detail: { category: str(r.category), replyEmail: str(r.reply_email) },
  };
}

export async function listInbox(
  supabase: SupabaseClient,
  kind: InboxKind,
  status: string | null,
  page: number,
  search = "",
  exactPath = "",
): Promise<Paged<InboxRow>> {
  let query = supabase
    .from(INBOX_TABLE[kind])
    .select(INBOX_COLUMNS[kind], { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  // search는 parseInboxQuery로 필터 문법 문자를 이미 뺀 값만 받는다.
  if (exactPath && kind === "error_report") query = query.eq("path", exactPath);
  if (search && kind === "error_report") query = query.or(`path.ilike.%${search}%,text.ilike.%${search}%`);
  if (search && kind === "course_request") query = query.ilike("text", `%${search}%`);
  const { data, error, count } = await query;
  if (error) throw error;
  return toPaged(asRows(data).map((r) => toInboxRow(kind, r)), count ?? 0, page);
}

export interface InboxSummary {
  readonly counts: Readonly<Record<string, number>>;
  readonly tools: readonly { readonly tool: string; readonly n: number }[];
  readonly doneThisMonth: number;
}

export async function getInboxSummary(supabase: SupabaseClient, kind: InboxKind): Promise<InboxSummary> {
  const { data, error } = await supabase.rpc("admin_inbox_summary", { p_kind: kind });
  if (error) throw error;
  const d = typeof data === "object" && data !== null ? (data as Row) : {};
  const rawCounts = typeof d.counts === "object" && d.counts !== null ? (d.counts as Row) : {};
  const counts: Record<string, number> = {};
  for (const [key, value] of Object.entries(rawCounts)) counts[key] = num(value);
  const tools = Array.isArray(d.tools) ? (d.tools as Row[]).map((t) => ({ tool: str(t.tool), n: num(t.n) })) : [];
  return { counts, tools, doneThisMonth: num(d.done_this_month) };
}

export interface ErrorReportGroup {
  readonly path: string;
  readonly reportCount: number;
  readonly openCount: number;
  readonly topCategory: string;
  readonly lastVerified: string;
  readonly latestAt: string;
}

export async function listErrorReportGroups(
  supabase: SupabaseClient,
  status: string | null,
  search: string,
  page: number,
): Promise<Paged<ErrorReportGroup>> {
  const { data, error } = await supabase.rpc("admin_error_report_groups", {
    p_status: status,
    p_query: search,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) throw error;
  const rows = asRows(data);
  return toPaged(
    rows.map((r) => ({
      path: str(r.path),
      reportCount: num(r.report_count),
      openCount: num(r.open_count),
      topCategory: str(r.top_category),
      lastVerified: str(r.last_verified),
      latestAt: str(r.latest_at),
    })),
    totalOf(rows),
    page,
  );
}
