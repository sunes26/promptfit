import type { SupabaseClient } from "@supabase/supabase-js";
import { mapDbError, type ActionKind } from "./action-errors";
import type { ActionFailure } from "./action-types";

export type ToggleTarget =
  | { readonly table: "board_post_likes"; readonly column: "post_id"; readonly kind: ActionKind }
  | { readonly table: "board_comment_likes"; readonly column: "comment_id"; readonly kind: ActionKind }
  | { readonly table: "board_scraps"; readonly column: "post_id"; readonly kind: ActionKind };

export const POST_LIKE: ToggleTarget = { table: "board_post_likes", column: "post_id", kind: "like" };
export const COMMENT_LIKE: ToggleTarget = { table: "board_comment_likes", column: "comment_id", kind: "like" };
export const POST_SCRAP: ToggleTarget = { table: "board_scraps", column: "post_id", kind: "scrap" };

const UNIQUE_VIOLATION = "23505";

/**
 * 추천·스크랩 켜고 끄기. 현재 상태를 서버에서 읽어 있으면 지우고 없으면 넣는다.
 * 두 번 빠르게 눌러 이미 들어 있는 행에 또 넣게 되면(23505) 이미 켜진 것으로 본다.
 * 개수는 DB 트리거가 센다.
 */
export async function toggleMembership(
  supabase: SupabaseClient,
  target: ToggleTarget,
  targetId: number,
  userId: string,
): Promise<{ readonly ok: true; readonly active: boolean } | ActionFailure> {
  const { table, column, kind } = target;
  const existing = await supabase
    .from(table)
    .select(column)
    .eq("user_id", userId)
    .eq(column, targetId)
    .maybeSingle();
  if (existing.error) return mapDbError(existing.error, kind);

  if (existing.data) {
    const removed = await supabase.from(table).delete().eq("user_id", userId).eq(column, targetId);
    if (removed.error) return mapDbError(removed.error, kind);
    return { ok: true, active: false };
  }

  const added = await supabase.from(table).insert({ user_id: userId, [column]: targetId });
  if (added.error && added.error.code !== UNIQUE_VIOLATION) return mapDbError(added.error, kind);
  return { ok: true, active: true };
}
