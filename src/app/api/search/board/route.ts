import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { resolveAnonymousClient } from "@/lib/board/action-context";
import { currentBoardNow } from "@/lib/board/now";
import { logBoardRepositoryError } from "@/lib/board/repository/log";
import { createSupabaseBoardRepository } from "@/lib/board/repository/supabase";
import { normalizeBoardSearchQuery } from "@/lib/board/search-params";
import { toBoardSearchResponse } from "@/lib/board/site-search";
import { rateLimit } from "@/lib/rate-limit";

/**
 * 통합 검색 화면이 입력이 멈출 때마다 부르므로 게시판 목록 검색(1분 30번)과 따로 센다.
 * 화면은 입력 뒤 잠깐 기다렸다 한 번만 부른다(useBoardSearch).
 */
const LIMIT = { limit: 40, windowMs: 60_000 } as const;

function json(status: number, body: unknown, headers?: Record<string, string>): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** 프록시가 넘긴 첫 번째 IP. 원문은 저장하지 않고 SHA-256으로만 키를 만든다. */
function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  return `site-search-board:${createHash("sha256").update(ip).digest("hex")}`;
}

/**
 * 통합 검색(/search)의 게시판 결과: 공개 글 최신순 상위 3개 + 전체 수.
 * 기존 검색 RPC(board_search_posts, 0033)를 재사용한다. security invoker라 board_posts의 RLS(보이는 글만)가 걸리고
 * 함수 안에서도 status = 'visible'로 거른다. 숨김(신고 누적·관리자)·삭제 글은 나오지 않는다.
 * Supabase 설정이 없거나 조회가 실패하면 503 — 화면은 게시판 묶음만 숨긴다(시드 글은 보여 주지 않는다).
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const q = normalizeBoardSearchQuery(request.nextUrl.searchParams.get("q"));
  if (!q) return json(400, { error: "invalid_query" });

  const limited = await rateLimit(clientKey(request), LIMIT);
  if (!limited.ok) return json(429, { error: "rate_limited" }, { "Retry-After": String(limited.retryAfter) });

  const client = await resolveAnonymousClient();
  if (!client) return json(503, { error: "unavailable" });

  try {
    const repo = createSupabaseBoardRepository(() => Promise.resolve(client));
    const result = await repo.queryPosts({ category: "all", sort: "latest", page: 1, q });
    return json(200, toBoardSearchResponse(result.posts, result.total, q, currentBoardNow()));
  } catch (error) {
    logBoardRepositoryError("siteSearch", error);
    return json(503, { error: "unavailable" });
  }
}
