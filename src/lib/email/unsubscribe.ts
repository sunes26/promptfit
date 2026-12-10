import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { UnsubscribeKind, UnsubscribeRequest } from "./unsubscribe-token";

/** 수신 거부: 해당 알림 열 하나만 끈다. 없는 회원(탈퇴)이어도 성공으로 본다(더 보낼 곳이 없다). */

const COLUMN: Readonly<Record<UnsubscribeKind, "notify_news" | "notify_content" | "notify_comment">> = {
  news: "notify_news",
  content: "notify_content",
  comment: "notify_comment",
};

export const UNSUBSCRIBE_LABEL: Readonly<Record<UnsubscribeKind, string>> = {
  news: "뉴스 브리핑 메일",
  content: "새 코스·가이드 알림",
  comment: "댓글 알림 메일",
};

export async function applyUnsubscribe(db: SupabaseClient, request: UnsubscribeRequest): Promise<void> {
  const { error } = await db
    .from("profiles")
    .update({ [COLUMN[request.kind]]: false })
    .eq("id", request.userId);
  if (error) throw new Error(`unsubscribe failed: ${error.code ?? "unknown"}`);
}
