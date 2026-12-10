import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { MemberFilter } from "@/components/admin/members/members-model";
import { PAGE_SIZE, type Paged } from "./queries";

export interface MemberRow {
  readonly userId: string;
  readonly nickname: string;
  readonly role: string;
  readonly joinedAt: string;
  readonly lastSeenAt: string | null;
  readonly postCount: number;
  readonly commentCount: number;
  readonly banUntil: string | null;
  readonly sanctionCount: number;
  /** 관리자에게만 온다. 운영진에게는 null. */
  readonly email: string | null;
}

export interface MemberSanction {
  readonly kind: string;
  readonly reason: string;
  readonly until: string | null;
  readonly createdAt: string;
}

export interface MemberDetail {
  readonly id: string;
  readonly nickname: string;
  readonly role: string;
  readonly joinedAt: string;
  readonly banUntil: string | null;
  readonly protectedTarget: boolean;
  readonly postCount: number;
  readonly commentCount: number;
  readonly sanctions: readonly MemberSanction[];
  readonly email: string | null;
  readonly viewerIsAdmin: boolean;
  readonly isSelf: boolean;
}

export type MemberCounts = Readonly<Record<MemberFilter, number>>;

type Row = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strOrNull = (v: unknown): string | null => (typeof v === "string" ? v : null);
const num = (v: unknown): number => (typeof v === "number" ? v : Number(v) || 0);

export async function listMembers(
  supabase: SupabaseClient,
  filter: MemberFilter,
  search: string,
  page: number,
): Promise<Paged<MemberRow>> {
  const { data, error } = await supabase.rpc("admin_list_members", {
    p_filter: filter,
    p_query: search,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (error) throw error;
  const raw = Array.isArray(data) ? (data as Row[]) : [];
  const rows: MemberRow[] = raw.map((r) => ({
    userId: str(r.user_id),
    nickname: str(r.nickname),
    role: str(r.role),
    joinedAt: str(r.joined_at),
    lastSeenAt: strOrNull(r.last_seen_at),
    postCount: num(r.post_count),
    commentCount: num(r.comment_count),
    banUntil: strOrNull(r.ban_until),
    sanctionCount: num(r.sanction_count),
    email: strOrNull(r.email),
  }));
  const total = raw.length > 0 ? num(raw[0]?.total_count) : 0;
  const pageCount = rows.length === 0 && page > 1 ? page : Math.max(1, Math.ceil(total / PAGE_SIZE));
  return { rows, total, page, pageCount };
}

export async function getMemberCounts(supabase: SupabaseClient): Promise<MemberCounts> {
  const { data, error } = await supabase.rpc("admin_member_counts");
  if (error) throw error;
  const d = (typeof data === "object" && data !== null ? data : {}) as Row;
  return { all: num(d.all), sanctioned: num(d.sanctioned), staff: num(d.staff), recent: num(d.recent) };
}

export async function getMemberDetail(supabase: SupabaseClient, userId: string): Promise<MemberDetail | null> {
  const { data, error } = await supabase.rpc("admin_member_detail", { p_user_id: userId });
  if (error) throw error;
  if (typeof data !== "object" || data === null) return null;
  const d = data as Row;
  const list = Array.isArray(d.sanctions) ? (d.sanctions as Row[]) : [];
  return {
    id: str(d.id),
    nickname: str(d.nickname),
    role: str(d.role),
    joinedAt: str(d.joined_at),
    banUntil: strOrNull(d.ban_until),
    protectedTarget: d.protected === true,
    email: strOrNull(d.email),
    viewerIsAdmin: d.viewer_is_admin === true,
    isSelf: d.is_self === true,
    postCount: num(d.post_count),
    commentCount: num(d.comment_count),
    sanctions: list.map((s) => ({
      kind: str(s.kind),
      reason: str(s.reason),
      until: strOrNull(s.until),
      createdAt: str(s.created_at),
    })),
  };
}
