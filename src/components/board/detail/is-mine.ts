import type { ViewerState } from "@/lib/board/viewer";

/** 지금 보는 사람이 이 글·댓글의 작성자인지. 비로그인이거나 작성자를 모르면(시드) false. */
export function isMine(viewer: Pick<ViewerState, "userId">, authorId: string | undefined): boolean {
  return viewer.userId !== undefined && authorId !== undefined && viewer.userId === authorId;
}
