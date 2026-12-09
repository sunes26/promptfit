import type { BoardListQuery } from "../search-params";
import type { BoardListResult } from "../query";
import type { BoardCategoryId, BoardPost } from "../schema";
import type { ViewerState } from "../viewer";

/**
 * 게시판 읽기 저장소. 시드 어댑터(개발·테스트·Supabase 미설정)와 Supabase 어댑터가 같은 모양을 지킨다.
 * 화면은 `getBoardRepository()`만 부르고 어느 쪽인지 모른다.
 */
export interface BoardRepository {
  readonly kind: "seed" | "supabase";
  queryPosts(query: BoardListQuery): Promise<BoardListResult>;
  getCategoryCounts(): Promise<Record<BoardCategoryId | "all", number>>;
  /** 공지 포함. 댓글은 오래된 순(대댓글은 replyTo로 연결). 없거나 숨김·삭제면 undefined */
  getPost(id: number): Promise<BoardPost | undefined>;
  getAdjacentPosts(id: number): Promise<{ prev?: BoardPost; next?: BoardPost }>;
  getPopularThisWeek(limit?: number): Promise<BoardPost[]>;
  getUnansweredQuestions(limit?: number): Promise<BoardPost[]>;
  /** 이 글에서 내가 추천·스크랩한 것. 로그인하지 않았거나 시드면 ANONYMOUS_VIEWER */
  getViewerState(postId: number): Promise<ViewerState>;
}
