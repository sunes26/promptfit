import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { resolveAnonymousClient } from "@/lib/board/action-context";
import { targetIdSchema } from "@/lib/board/action-schemas";
import { boardViewApiPath, VIEW_COOKIE_MAX_AGE_SECONDS, viewCookieName } from "@/lib/board/constants";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";

const LIMIT = { limit: 60, windowMs: 60_000 } as const;

/**
 * 조회수 +1. 같은 사람은 글마다 24시간에 한 번만 센다(쿠키).
 * 서버 액션이 아니라 Route Handler인 이유: 서버 액션에서 쿠키를 쓰면 Next가 현재 글 화면을 서버에서 한 번 더 그린다.
 * 경로가 /board 밖이라 proxy(글 존재 확인·세션 갱신)도 거치지 않는다. 조회수는 대략치라 실패는 조용히 넘긴다(204).
 */
function respond(status: number, headers?: Record<string, string>): NextResponse {
  return new NextResponse(null, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** 다른 사이트가 방문자 브라우저로 조회수를 올리지 못하게, 같은 출처에서 온 요청만 받는다. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(ip).digest("hex");
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/board/[id]/view">): Promise<NextResponse> {
  if (!isSameOrigin(request)) return respond(403);

  const { id: rawId } = await ctx.params;
  const parsed = targetIdSchema.safeParse(/^\d{1,16}$/.test(rawId) ? Number(rawId) : NaN);
  if (!parsed.success) return respond(400);
  const postId = parsed.data;

  const cookieName = viewCookieName(postId);
  if (request.cookies.has(cookieName)) return respond(204);

  const limited = await rateLimit(`board-view:${clientKey(request)}`, LIMIT);
  if (!limited.ok) return respond(429, { "Retry-After": String(limited.retryAfter) });

  try {
    const supabase = await resolveAnonymousClient();
    if (!supabase) return respond(204);
    const { error } = await supabase.rpc("increment_post_views", { p_post_id: postId });
    if (error) return respond(204);
  } catch (error) {
    reportError(error, { route: "board-view" });
    return respond(204);
  }

  const response = respond(204);
  response.cookies.set(cookieName, "1", {
    httpOnly: true,
    sameSite: "lax",
    maxAge: VIEW_COOKIE_MAX_AGE_SECONDS,
    path: boardViewApiPath(postId),
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
