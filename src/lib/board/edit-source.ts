import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { reportError } from "@/lib/monitoring";
import type { BoardCategoryId } from "./schema";
import { boardCategoryIdSchema } from "./schema";

/** 수정 화면이 채울 글 원문. 목록·상세용 변환(문단 나누기)을 거치지 않은 값이다. */
export interface EditablePost {
  readonly id: number;
  readonly category: BoardCategoryId;
  readonly title: string;
  readonly body: string;
}

/**
 * 내가 쓴, 보이는 글 하나의 원문. 글이 없거나 숨김·삭제됐거나 내 글이 아니거나 공지면 null.
 * 읽기 정책(RLS)은 보이는 글만 주므로 삭제·숨김은 여기서 따로 거르지 않는다.
 */
export async function loadEditablePost(
  supabase: SupabaseClient,
  postId: number,
  userId: string,
): Promise<EditablePost | null> {
  try {
    const { data, error } = await supabase
      .from("board_posts")
      .select("id, category, title, body")
      .eq("id", postId)
      .eq("author_id", userId)
      .maybeSingle();
    if (error || !data) {
      if (error) reportError(error, { where: "board/loadEditablePost" });
      return null;
    }
    const category = boardCategoryIdSchema.safeParse(data.category);
    if (!category.success) return null;
    return { id: Number(data.id), category: category.data, title: String(data.title), body: String(data.body) };
  } catch (error) {
    reportError(error, { where: "board/loadEditablePost" });
    return null;
  }
}
