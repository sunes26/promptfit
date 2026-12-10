import "server-only";

import { reportError } from "@/lib/monitoring";
import { resolveAnonymousClient } from "./action-context";
import { parseWriteBan, type WriteBan } from "./write-ban";

/** 지금 로그인한 사람의 글쓰기 제한. 확인에 실패하면 null(작성은 DB가 한 번 더 막는다). */
export async function getWriteBan(): Promise<WriteBan | null> {
  try {
    const supabase = await resolveAnonymousClient();
    if (!supabase) return null;
    const { data, error } = await supabase.rpc("my_write_ban_status");
    if (error) {
      reportError(error, { where: "board/write-ban" });
      return null;
    }
    return parseWriteBan(data);
  } catch (error: unknown) {
    reportError(error, { where: "board/write-ban" });
    return null;
  }
}
