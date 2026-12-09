import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { categoryPrefixes, type AuditCategory } from "@/components/admin/audit/audit-model";
import { PAGE_SIZE, type Paged } from "./queries";

export interface AuditRow {
  readonly id: number;
  readonly createdAt: string;
  readonly automatic: boolean;
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly note: string | null;
  readonly after: Readonly<Record<string, unknown>> | null;
}

type Row = Record<string, unknown>;

function toRow(r: Row): AuditRow {
  return {
    id: Number(r.id) || 0,
    createdAt: typeof r.created_at === "string" ? r.created_at : "",
    automatic: r.actor_id === null || r.actor_id === undefined,
    action: typeof r.action === "string" ? r.action : "",
    targetType: typeof r.target_type === "string" ? r.target_type : "",
    targetId: typeof r.target_id === "string" ? r.target_id : "",
    note: typeof r.note === "string" ? r.note : null,
    after: typeof r.after === "object" && r.after !== null ? (r.after as Row) : null,
  };
}

const COLUMNS = "id,actor_id,action,target_type,target_id,note,after,created_at";

/** 분류·검색 필터. search는 parseAuditQuery로 필터 문법 문자를 이미 뺀 값만 받는다. */
function filtered(supabase: SupabaseClient, category: AuditCategory, search: string, countExact: boolean) {
  let query = supabase
    .from("admin_audit_logs")
    .select(COLUMNS, countExact ? { count: "exact" } : undefined)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  const prefixes = categoryPrefixes(category);
  if (prefixes.length > 0) query = query.or(prefixes.map((p) => `action.like.${p}%`).join(","));
  if (search) query = query.or(`target_id.eq.${search},note.ilike.%${search}%`);
  return query;
}

/** 감사 로그는 관리자만 읽는다(RLS audit_select_admin). 호출하는 쪽이 requireAdmin()을 거쳐야 한다. */
export async function listAuditLogs(
  supabase: SupabaseClient,
  category: AuditCategory,
  search: string,
  page: number,
): Promise<Paged<AuditRow>> {
  const { data, error, count } = await filtered(supabase, category, search, true).range(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE - 1,
  );
  if (error) throw error;
  const rows = (Array.isArray(data) ? (data as unknown as Row[]) : []).map(toRow);
  const total = count ?? 0;
  const pageCount = rows.length === 0 && page > 1 ? page : Math.max(1, Math.ceil(total / PAGE_SIZE));
  return { rows, total, page, pageCount };
}

export async function exportAuditLogs(
  supabase: SupabaseClient,
  category: AuditCategory,
  search: string,
  limit: number,
): Promise<readonly AuditRow[]> {
  const { data, error } = await filtered(supabase, category, search, false).limit(limit);
  if (error) throw error;
  return (Array.isArray(data) ? (data as unknown as Row[]) : []).map(toRow);
}
