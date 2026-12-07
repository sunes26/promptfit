/**
 * 결과 영역 최소 높이. 첫 화면에서 푸터가 보이지 않을 만큼 잡아 두어,
 * 검색 인덱스를 받아 결과가 그려질 때 푸터가 밀려 내려가며 생기는 화면 밀림을 막는다.
 */
export const SEARCH_AREA_MIN_HEIGHT = "min-h-[max(28rem,calc(100svh-12rem))]";

/** 검색창 안내 글. 서버가 먼저 그리는 SearchFallback과 SearchPage가 같은 글을 쓴다. */
export const SEARCH_PLACEHOLDER = "강의, 가이드, 템플릿, 스킬, MCP 검색";

/** SearchField(src/components/ui)의 입력창과 같은 모양. 대체 화면이 바뀌어 보이지 않게 맞춘다. */
export const SEARCH_INPUT_CLASS =
  "min-h-12 w-full appearance-none rounded-full border border-border-input bg-bg-search pl-11 pr-24 text-body-sm text-text-primary transition-shadow placeholder:text-text-placeholder focus:border-accent focus:bg-bg-card focus:shadow-focus focus:outline-none focus:ring-1 focus:ring-accent [&::-webkit-search-cancel-button]:hidden";
