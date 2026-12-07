import { buildSearchIndex } from "@/lib/search/build-index";

/**
 * 엣지(s-maxage)에는 배포 때까지 두고(배포하면 Vercel이 비운다), 브라우저는 5분만 둔다
 * (오래된 JSON이 새 HTML과 섞이지 않게). CATALOG_JSON_CACHE와 같은 값.
 */
const SEARCH_INDEX_CACHE = "public, max-age=300, s-maxage=31536000, stale-while-revalidate=86400";

/** 빌드 때 만들어 정적 파일처럼 내려 준다. 요청 정보를 읽지 않는다. */
export function GET(): Response {
  const body = JSON.stringify(buildSearchIndex());
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": SEARCH_INDEX_CACHE,
    },
  });
}
