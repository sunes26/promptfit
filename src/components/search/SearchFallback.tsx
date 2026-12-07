import { Search } from "lucide-react";
import { SEARCH_INPUT_CLASS, SEARCH_PLACEHOLDER } from "./layout-constants";

const INPUT_ID = "search-fallback-q";

/**
 * 검색 화면이 준비되기 전에 서버가 먼저 내보내는 검색창.
 * 자바스크립트 없이도 주소창 ?q= 로 보내는 진짜 폼이다. 검색어가 없을 때 화면(SearchIdle)은
 * Suspense 바깥(app/search/page.tsx)에서 따로 그려, 하이드레이션이 끝나도 같은 노드가 남는다.
 * 구조는 SearchPage의 검색창 부분과 같게 맞춘다.
 */
export function SearchFallback() {
  return (
    <div>
      <div>
        <form role="search" action="/search" method="get" className="relative">
          <label htmlFor={INPUT_ID} className="sr-only">
            검색
          </label>
          <Search
            aria-hidden="true"
            strokeWidth={1.75}
            className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-text-secondary"
          />
          <input
            id={INPUT_ID}
            type="search"
            name="q"
            placeholder={SEARCH_PLACEHOLDER}
            className={SEARCH_INPUT_CLASS}
          />
        </form>
      </div>
    </div>
  );
}
