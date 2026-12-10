import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 발송 기록(0032 notification_deliveries). dedupe_key마다 한 행만 생긴다.
 * claim이 새 행을 만들었을 때만 보낸다 → 크론이 두 번 돌거나 재시도해도 한 통.
 */

export type DeliveryKind =
  | "comment"
  | "news"
  | "content"
  | "newsletter"
  | "newsletter_confirm"
  | "consent_notice"
  | "consent_reconfirm";

/**
 * 누구에게 보낸 메일인지: 회원(profiles.id) 또는 비회원 구독자(newsletter_subscribers.id, 0035).
 * none은 수신 거부로 구독 행이 이미 지워진 비회원에게 처리 결과를 다시 알릴 때만 쓴다(consent_notice 한정, 0036).
 */
export type DeliveryOwner = { readonly userId: string } | { readonly subscriberId: string } | { readonly none: true };

export function ownerColumns(owner: DeliveryOwner): { user_id: string | null; subscriber_id: string | null } {
  if ("none" in owner) return { user_id: null, subscriber_id: null };
  return "userId" in owner
    ? { user_id: owner.userId, subscriber_id: null }
    : { user_id: null, subscriber_id: owner.subscriberId };
}
export type DeliveryStatus = "sent" | "failed" | "dry_run" | "skipped";

const TABLE = "notification_deliveries";

export interface ClaimInput {
  readonly owner: DeliveryOwner;
  readonly kind: DeliveryKind;
  readonly dedupeKey: string;
}

/** 새로 선점했으면 행 id, 이미 있으면 null. DB 오류는 던진다. */
export async function claimDelivery(db: SupabaseClient, input: ClaimInput): Promise<number | null> {
  const { data, error } = await db
    .from(TABLE)
    .upsert(
      { ...ownerColumns(input.owner), kind: input.kind, dedupe_key: input.dedupeKey, status: "pending" },
      { onConflict: "dedupe_key", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw new Error(`claim failed: ${error.code ?? "unknown"}`);
  const row = Array.isArray(data) ? data[0] : undefined;
  return row && typeof row.id === "number" ? row.id : null;
}

export async function finishDelivery(
  db: SupabaseClient,
  id: number,
  result: { readonly status: DeliveryStatus; readonly providerMessageId?: string; readonly errorCode?: string },
): Promise<void> {
  const { error } = await db
    .from(TABLE)
    .update({
      status: result.status,
      provider_message_id: result.providerMessageId ?? null,
      error_code: result.errorCode?.slice(0, 100) ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error(`finish failed: ${error.code ?? "unknown"}`);
}

/** 이 받는 사람에게 같은 접두어(예: 같은 글의 댓글 알림)를 since 이후에 보냈는지. */
export async function sentRecently(
  db: SupabaseClient,
  input: { readonly userId: string; readonly kind: DeliveryKind; readonly keyPrefix: string; readonly since: Date },
): Promise<boolean> {
  const { count, error } = await db
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .eq("user_id", input.userId)
    .eq("kind", input.kind)
    .like("dedupe_key", `${input.keyPrefix.replace(/[\\%_]/g, (c) => `\\${c}`)}%`)
    .in("status", ["sent", "dry_run", "pending"])
    .gte("created_at", input.since.toISOString());
  if (error) throw new Error(`recent check failed: ${error.code ?? "unknown"}`);
  return (count ?? 0) > 0;
}
