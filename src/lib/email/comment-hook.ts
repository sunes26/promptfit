import "server-only";

import { after } from "next/server";
import { reportError } from "@/lib/monitoring";
import { notifyNewComment } from "./notify-comment";
import { createEmailContext } from "./server";

/**
 * 댓글 등록 응답을 보낸 뒤에 알림 메일을 처리한다(등록 속도에 영향 없음, 실패해도 댓글은 그대로).
 * after()는 재시도하지 않는다: 실패는 notification_deliveries에 'failed'로 남는다.
 */
export function scheduleCommentNotification(postId: number, authorId: string): void {
  after(async () => {
    const ctx = createEmailContext();
    if (!ctx) return;
    try {
      await notifyNewComment(ctx, { postId, authorId });
    } catch (error) {
      reportError(error, { where: "email/commentNotification" });
    }
  });
}
