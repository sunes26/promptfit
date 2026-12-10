import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { UnsubscribeKind, UnsubscribeRequest } from "./unsubscribe-token";

/**
 * 수신 거부.
 *  - 회원(news·content·comment): 해당 알림 열 하나만 끈다. 없는 회원(탈퇴)이어도 성공으로 본다.
 *  - 비회원 구독자(newsletter): 구독 행을 지운다(이메일을 더 갖고 있을 이유가 없다). 이미 없어도 성공.
 */

type MemberKind = Exclude<UnsubscribeKind, "newsletter">;

const COLUMN: Readonly<Record<MemberKind, "notify_news" | "notify_content" | "notify_comment">> = {
  news: "notify_news",
  content: "notify_content",
  comment: "notify_comment",
};

export const UNSUBSCRIBE_LABEL: Readonly<Record<UnsubscribeKind, string>> = {
  news: "뉴스 브리핑 메일",
  content: "새 코스·가이드 알림",
  comment: "댓글 알림 메일",
  newsletter: "뉴스 브리핑 메일",
};

export async function applyUnsubscribe(db: SupabaseClient, request: UnsubscribeRequest): Promise<void> {
  if (request.kind === "newsletter") {
    const { error } = await db.from("newsletter_subscribers").delete().eq("id", request.userId);
    if (error) throw new Error(`unsubscribe failed: ${error.code ?? "unknown"}`);
    return;
  }
  const { error } = await db
    .from("profiles")
    .update({ [COLUMN[request.kind]]: false })
    .eq("id", request.userId);
  if (error) throw new Error(`unsubscribe failed: ${error.code ?? "unknown"}`);
}
