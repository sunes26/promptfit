import "server-only";

import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 광고성 정보 수신 동의 이력(0036 marketing_consent_events).
 * 회원의 이력은 DB 트리거가 남기고, 비회원 구독자의 이력은 여기서 남긴다. 이메일은 해시만 저장한다.
 */

export type ConsentChannel = "news" | "content" | "newsletter";
export type ConsentAction = "opt_in" | "opt_out";
export type ConsentSource = "signup" | "settings" | "confirm" | "unsubscribe" | "withdraw";

export const CONSENT_CHANNEL_LABEL: Readonly<Record<ConsentChannel, string>> = {
  news: "뉴스 브리핑 메일",
  content: "새 코스·가이드 알림",
  newsletter: "뉴스 브리핑 메일",
};

const TABLE = "marketing_consent_events";

/** 소문자로 맞춘 이메일의 SHA-256(hex). DB 트리거의 sha256(lower(email))과 같은 값이다. */
export function emailHash(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase(), "utf8").digest("hex");
}

export interface SubscriberConsentInput {
  readonly subscriberId: string;
  readonly email: string;
  readonly action: ConsentAction;
  readonly source: Extract<ConsentSource, "confirm" | "unsubscribe">;
  readonly now: Date;
}

/** 비회원 구독자의 동의·거부 이력을 남기고 이력 id를 돌려준다. */
export async function recordSubscriberConsent(db: SupabaseClient, input: SubscriberConsentInput): Promise<number | string> {
  const { data, error } = await db
    .from(TABLE)
    .insert({
      audience: "subscriber",
      subscriber_id: input.subscriberId,
      email_hash: emailHash(input.email),
      channel: "newsletter",
      action: input.action,
      source: input.source,
      occurred_at: input.now.toISOString(),
      // 통지를 마칠 때까지만 둔다(크론이 다시 시도할 때 쓴다). 마치면 markNoticeSent가 비운다.
      notice_email: input.email,
    })
    .select("id")
    .maybeSingle();
  if (error || !data) throw new Error(`consent record failed: ${error?.code ?? "no_row"}`);
  return (data as { id: number | string }).id;
}

/** 통지를 마친 이력에 시각을 찍고, 안내용 이메일을 비운다. */
export async function markNoticeSent(db: SupabaseClient, ids: readonly (number | string)[], now: Date): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await db.from(TABLE).update({ notice_sent_at: now.toISOString(), notice_email: null }).in("id", [...ids]);
  if (error) throw new Error(`consent notice mark failed: ${error.code ?? "unknown"}`);
}
