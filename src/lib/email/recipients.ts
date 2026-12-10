import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 받는 사람 찾기. 조건: 해당 notify_* 가 켜져 있고, 탈퇴하지 않았고(deleted_at 없음),
 * 이메일 확인을 마친 계정. 탈퇴하면 auth 계정이 지워지므로 주소도 찾을 수 없다(이중 안전).
 */

export type NotifyColumn = "notify_news" | "notify_content" | "notify_comment";

export interface Recipient {
  readonly userId: string;
  readonly email: string;
  readonly nickname: string;
}

const PAGE = 500;
const LOOKUP_CONCURRENCY = 5;

interface ProfileRow {
  readonly id: string;
  readonly nickname: string | null;
}

/** 켜 둔 회원 id(+닉네임). ids를 주면 그 안에서만 찾는다. */
export async function optedInProfiles(
  db: SupabaseClient,
  column: NotifyColumn,
  ids?: readonly string[],
): Promise<readonly ProfileRow[]> {
  const rows: ProfileRow[] = [];
  for (let from = 0; ; from += PAGE) {
    let query = db.from("profiles").select("id, nickname").eq(column, true).is("deleted_at", null).order("id");
    if (ids) query = query.in("id", [...ids]);
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) throw new Error(`profiles query failed: ${error.code ?? "unknown"}`);
    const page = (data ?? []) as ProfileRow[];
    rows.push(...page);
    if (page.length < PAGE || ids) break;
  }
  return rows;
}

/** 확인된 이메일만 돌려준다. 계정이 없거나(탈퇴) 확인 전이거나 정지면 null. */
export async function confirmedEmail(db: SupabaseClient, userId: string): Promise<string | null> {
  const { data, error } = await db.auth.admin.getUserById(userId);
  if (error || !data.user) return null;
  const user = data.user as { email?: string; email_confirmed_at?: string | null; banned_until?: string | null };
  if (!user.email || !user.email_confirmed_at) return null;
  if (user.banned_until && Date.parse(user.banned_until) > Date.now()) return null;
  return user.email;
}

export async function resolveRecipients(
  db: SupabaseClient,
  profiles: readonly ProfileRow[],
): Promise<readonly Recipient[]> {
  const out: Recipient[] = [];
  for (let i = 0; i < profiles.length; i += LOOKUP_CONCURRENCY) {
    const chunk = profiles.slice(i, i + LOOKUP_CONCURRENCY);
    const emails = await Promise.all(chunk.map((p) => confirmedEmail(db, p.id)));
    chunk.forEach((p, j) => {
      const email = emails[j];
      if (email) out.push({ userId: p.id, email, nickname: p.nickname ?? "회원" });
    });
  }
  return out;
}
