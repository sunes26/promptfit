import { buildSearchIndex } from "@/lib/search/build-index";

/** 빌드 때 만들어 정적 파일처럼 내려 준다. 요청 정보를 읽지 않는다. */
export function GET(): Response {
  const body = JSON.stringify(buildSearchIndex());
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
