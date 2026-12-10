import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { rateLimit, type RateLimitResult } from "@/lib/rate-limit";

/** 게시판 검색 요청 한도: 같은 접속(IP 해시)당 1분에 30번. 검색은 DB를 훑으므로 목록보다 빡빡하게 둔다. */
export const BOARD_SEARCH_LIMIT = { limit: 30, windowMs: 60_000 } as const;

/** 프록시가 넘긴 첫 번째 IP. 원문은 저장하지 않고 SHA-256으로만 키를 만든다. */
export function boardSearchLimitKey(forwardedFor: string | null, realIp: string | null): string {
  const ip = forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return `board-search:${createHash("sha256").update(ip).digest("hex")}`;
}

/** 검색어가 있는 목록 요청마다 한 번 센다(페이지에서 react cache로 감싸 요청당 한 번만 부른다). */
export async function checkBoardSearchLimit(): Promise<RateLimitResult> {
  const h = await headers();
  return rateLimit(boardSearchLimitKey(h.get("x-forwarded-for"), h.get("x-real-ip")), BOARD_SEARCH_LIMIT);
}
