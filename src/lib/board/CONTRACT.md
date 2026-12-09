# board 공개 API 계약 (lib 담당이 구현, 화면 담당은 이것만 믿고 import)
`@/lib/board` (index.ts)가 아래를 export 한다. 타입은 `./schema`.

- currentBoardNow(nowMs = Date.now()): string — 지금 시각의 KST 'YYYY-MM-DDTHH:mm'. 서버 컴포넌트가 요청 시점(`await io()` 뒤)에 한 번 만들어 `now` props로 내려보낸다. 클라이언트 컴포넌트는 직접 부르지 않는다.
  (BOARD_REFERENCE_NOW 하드코딩은 제거됨. 시드 데이터 기준 시각 SEED_REFERENCE_NOW는 `./query`와 시드 어댑터 안에서만 쓴다.)
- BOARD_BASE_PATH = "/board"; boardPostPath(id)=`/board/${id}`; BOARD_WRITE_PATH="/board/write"
- PAGE_SIZE = 13 (공지는 페이지 크기와 별개로 1페이지 위에 고정)
- type BoardListQuery = { category: BoardCategoryId | "all"; sort: BoardSort; page: number }
- parseBoardSearchParams(raw: Record<string, string | string[] | undefined>): BoardListQuery
  잘못된/배열/빈 값은 기본값(all, latest, 1). page는 정수 ≥1만 허용.
- boardListHref(q: Partial<BoardListQuery>): string — 기본값인 항목은 쿼리에서 생략(`/board`, `/board?category=question&sort=popular&page=2`)
- queryBoardPosts(q: BoardListQuery): { notices: BoardPost[]; posts: BoardPost[]; total: number; page: number(보정됨); pageCount: number; hasMore: boolean }
  total/pageCount는 공지 제외. 요청 page가 pageCount 초과면 마지막 페이지로 보정. 공지는 category==="all"이고 page===1일 때만 notices에 담는다.
  정렬: latest=postedAt 내림차순(동률 id 내림차순), popular=likes 내림차순→views, comments=commentCount 내림차순→postedAt.
- getCategoryCounts(): Record<BoardCategoryId | "all", number> (공지 제외 실제 시드 개수)
- getBoardPost(id: number): BoardPost | undefined (공지 포함)
- getAdjacentPosts(id): { prev?: BoardPost; next?: BoardPost } — 공지 제외 최신순 목록 기준, prev=더 최신 글, next=더 오래된 글
- getPopularThisWeek(limit=5, now=SEED_REFERENCE_NOW): BoardPost[] — 최근 7일(now 기준, now보다 미래인 글 제외) 글을 views 내림차순. 시드 어댑터는 `createSeedBoardRepository({ now })`로 now를 받고 기본은 시드 기준 시각, Supabase 어댑터는 실제 현재 시각.
- getUnansweredQuestions(limit=3): BoardPost[] — commentCount<=3인 질문(댓글 수 기준만), 최신순
- formatBoardDate(postedAt, now = currentBoardNow()): string — now와 같은 날이면 'HH:mm', 아니면(미래 포함) 'MM.DD'; formatBoardRelative(postedAt, now = currentBoardNow()) — 미래·하루 이상은 날짜; formatBoardDateTime(postedAt): string ("2026.12.09 09:41"); formatCount(n): string ("1,204")
- getCategoryLabel(c: BoardPostCategory): string ("notice"→"공지")
- 모든 데이터는 deepFreeze. 파일: schema.ts / data/*.ts / query.ts / search-params.ts / format.ts / index.ts
