import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { SEARCH_AREA_MIN_HEIGHT } from "@/components/search/layout-constants";
import { SearchFallback } from "@/components/search/SearchFallback";
import { SearchIdle } from "@/components/search/SearchIdle";
import { SearchPage } from "@/components/search/SearchPage";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "검색";
const DESCRIPTION = "프롬핏의 강의, 가이드, 프롬프트 템플릿, 스킬, MCP를 한 번에 찾아요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false, follow: true },
  ...pageOpenGraph({ path: "/search", title: TITLE, description: DESCRIPTION }),
};

/**
 * 검색어가 있으면(SearchPage 루트가 data-search-active="true") 안내 화면을 숨긴다.
 * 안내 화면은 Suspense 바깥에서 서버가 그리는 노드 하나라서, 하이드레이션 때 다시 만들어지지 않는다(LCP 글 유지).
 */
const IDLE_HIDDEN_WHEN_ACTIVE = "[&:has([data-search-active=true])>[data-search-idle]]:hidden";

export default function SearchRoute() {
  return (
    <div className="pb-12 pt-5 md:pb-[72px] md:pt-7">
      <Container>
        <h1 className="text-h1 font-bold text-text-primary">검색</h1>
        <div className={`mt-4 ${IDLE_HIDDEN_WHEN_ACTIVE}`}>
          <Suspense fallback={<SearchFallback />}>
            <SearchPage />
          </Suspense>
          <div data-search-idle="" className={SEARCH_AREA_MIN_HEIGHT}>
            <SearchIdle />
          </div>
        </div>
      </Container>
    </div>
  );
}
