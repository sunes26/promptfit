import type { Metadata } from "next";
import { io } from "next/cache";
import { cache } from "react";
import { Container } from "@/components/layout/Container";
import { BoardHead } from "@/components/board/list/BoardHead";
import { BoardListView } from "@/components/board/list/BoardListView";
import { BoardSide } from "@/components/board/list/BoardSide";
import { BOARD_BASE_PATH, currentBoardNow, parseBoardSearchParams, type BoardListResult } from "@/lib/board";
import { boardListCanonicalPath } from "@/lib/board/list-canonical";
import { getBoardRepository } from "@/lib/board/repository";
import { checkBoardSearchLimit } from "@/lib/board/search-limit";
import { boardListRobots } from "@/lib/board/seo-robots";
import type { BoardCategoryId, BoardSort } from "@/lib/board/schema";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "게시판";
const DESCRIPTION =
  "막힌 건 물어보고, 잘 먹힌 프롬프트는 나눠요. 질문, 프롬프트 공유, 쓰는 법과 팁을 한곳에서 확인하세요.";

/**
 * searchParams와 DB(쿠키 세션)를 읽는 목록은 요청마다 그려지므로 막혀도 되는 경로로 둔다(news/courses 설정과 같음).
 * Supabase가 없으면 시드로 그려지지만 설정은 같다.
 */
export const instant = false;

type RawSearchParams = Record<string, string | string[] | undefined>;

interface BoardPageProps {
  searchParams: Promise<RawSearchParams>;
}

/** 한 요청 안에서 저장소를 한 번만 만든다(generateMetadata와 본문이 같이 쓴다). */
const requestRepository = cache(getBoardRepository);

/** 검색 요청 한도는 요청당 한 번만 센다(generateMetadata와 본문이 같이 부른다). */
const limitSearch = cache(checkBoardSearchLimit);

const LIMITED_RESULT: BoardListResult = Object.freeze({
  notices: [],
  posts: [],
  total: 0,
  page: 1,
  pageCount: 1,
  hasMore: false,
});

/** 검색 결과는 색인하지 않는다(무한한 주소 조합·얇은 콘텐츠). 링크는 따라가게 둔다. */
const SEARCH_ROBOTS: Metadata["robots"] = { index: false, follow: true };

/**
 * 목록과 분류별 글 수. generateMetadata(robots 판단)와 본문이 같은 값을 쓰므로 요청당 한 번만 조회한다.
 * react cache는 인자를 참조로 비교하므로 원시값으로 받는다.
 */
const loadList = cache(
  async (category: BoardCategoryId | "all", sort: BoardSort, page: number, q: string | undefined) => {
    // DB 읽기는 프리렌더에 들어가면 안 되므로 요청 시점까지 기다린다(저장소가 오류로 삼키기 전에).
    await io();
    const repo = requestRepository();
    if (q) {
      const limit = await limitSearch();
      if (!limit.ok) {
        return {
          result: LIMITED_RESULT,
          counts: await repo.getCategoryCounts(),
          retryAfter: limit.retryAfter,
        };
      }
    }
    const [result, counts] = await Promise.all([
      repo.queryPosts({ category, sort, page, ...(q ? { q } : {}) }),
      repo.getCategoryCounts(),
    ]);
    return { result, counts, retryAfter: undefined };
  },
);

export async function generateMetadata({ searchParams }: BoardPageProps): Promise<Metadata> {
  const query = parseBoardSearchParams(await searchParams);
  const { result, counts } = await loadList(query.category, query.sort, query.page, query.q);
  if (query.q) {
    return {
      title: `‘${query.q}’ 검색 결과 · ${TITLE}`,
      description: DESCRIPTION,
      alternates: { canonical: BOARD_BASE_PATH },
      robots: SEARCH_ROBOTS,
    };
  }
  const path = boardListCanonicalPath(query);
  return {
    title: TITLE,
    description: DESCRIPTION,
    // 1페이지는 /board, 2페이지부터와 분류 탭은 자기 주소. 정렬 변형은 정렬을 뺀 주소로 모은다.
    alternates: { canonical: path },
    // 시드 글이거나 글이 적거나 결과가 비었거나 범위 밖 page이면 색인하지 않는다.
    robots: boardListRobots({
      totalPosts: counts.all,
      filteredTotal: result.total,
      page: query.page,
      pageCount: result.pageCount,
    }),
    ...pageOpenGraph({ path, title: TITLE, description: DESCRIPTION }),
  };
}

export default async function BoardPage({ searchParams }: BoardPageProps) {
  const query = parseBoardSearchParams(await searchParams);
  // 요청 시점의 KST 현재 시각(분). 서버에서 한 번만 만들어 하위 컴포넌트에 props로 내려 hydration 차이를 막는다.
  await io();
  const now = currentBoardNow();
  const repo = requestRepository();
  const [{ result, counts, retryAfter }, popular, unanswered] = await Promise.all([
    loadList(query.category, query.sort, query.page, query.q),
    repo.getPopularThisWeek(5),
    repo.getUnansweredQuestions(3),
  ]);
  return (
    <Container as="section">
      <div className="mx-auto max-w-[1200px] pb-0 md:pb-[72px]">
        <BoardHead q={query.q} />
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_296px] lg:items-start lg:gap-9">
          <BoardListView
            query={query}
            result={result}
            counts={counts}
            now={now}
            searchRetryAfter={retryAfter}
          />
          <BoardSide popular={popular} unanswered={unanswered} now={now} />
        </div>
      </div>
    </Container>
  );
}
