/**
 * 지금 보는 사람이 이 글에서 한 일. 로그인하지 않았으면 모두 비어 있다.
 * 화면(PostDetail 이하)은 이 값만 믿고 버튼 상태와 로그인 안내를 정한다.
 */
export interface ViewerState {
  readonly loggedIn: boolean;
  readonly postLiked: boolean;
  readonly postScrapped: boolean;
  readonly likedCommentIds: readonly number[];
}

export const ANONYMOUS_VIEWER: ViewerState = {
  loggedIn: false,
  postLiked: false,
  postScrapped: false,
  likedCommentIds: [],
};
