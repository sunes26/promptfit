import { NextResponse } from "next/server";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";
import { REAUTH_ERROR_CODE, WITHDRAW_CONFIRM_TEXT, WITHDRAW_MESSAGES, isRecentAuth } from "@/lib/me/withdraw";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const HOUR_MS = 60 * 60 * 1000;

function fail(status: number, message: string, headers?: Record<string, string>, code?: string): NextResponse {
  return NextResponse.json({ success: false, error: { message, ...(code ? { code } : {}) } }, { status, headers });
}

/** 다른 사이트의 폼·스크립트가 로그인한 사용자 대신 부르지 못하게, 같은 출처에서 온 요청만 받는다. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readConfirm(request: Request): Promise<boolean> {
  try {
    const body: unknown = await request.json();
    return (
      typeof body === "object" &&
      body !== null &&
      (body as Record<string, unknown>).confirm === WITHDRAW_CONFIRM_TEXT
    );
  } catch {
    return false;
  }
}

/**
 * 회원 탈퇴. 계정(auth.users)을 지우면 DB 트리거(0006)가 프로필을 '탈퇴한회원xxxxxx'로 바꾸고 추천·스크랩을 지운다.
 * 작성한 글·댓글은 남는다. 본인 확인은 세션으로 하고, 대상 아이디는 요청 본문이 아니라 세션에서만 읽는다.
 * 이메일·소셜 회원 모두 최근 10분 안에 로그인한 세션이어야 한다(아니면 403 reauth_required → 화면이 재로그인 안내).
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOrigin(request)) return fail(403, WITHDRAW_MESSAGES.forbidden);
  if (!(await readConfirm(request))) return fail(400, WITHDRAW_MESSAGES.confirm);

  let userId: string;
  let recentlySignedIn: boolean;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return fail(401, WITHDRAW_MESSAGES.unauthorized);
    userId = data.user.id;
    // 재인증: 이 세션의 로그인 시각(amr)이 최근이어야 한다. 서명을 검증한 클레임만 읽는다.
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    recentlySignedIn =
      !claimsError &&
      claimsData?.claims.sub === userId &&
      isRecentAuth(claimsData.claims.amr, Math.floor(Date.now() / 1000));
  } catch (error) {
    reportError(error, { route: "account-withdraw", step: "session" });
    return fail(500, WITHDRAW_MESSAGES.server);
  }
  if (!recentlySignedIn) return fail(403, WITHDRAW_MESSAGES.reauth, undefined, REAUTH_ERROR_CODE);

  const limit = await rateLimit(`account-withdraw:${userId}`, { limit: 3, windowMs: HOUR_MS });
  if (!limit.ok) return fail(429, WITHDRAW_MESSAGES.rateLimited, { "Retry-After": String(limit.retryAfter) });

  const admin = createSupabaseAdminClient();
  if (!admin) return fail(503, WITHDRAW_MESSAGES.unavailable);

  try {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw error;
  } catch (error) {
    reportError(error, { route: "account-withdraw", step: "delete-user" });
    return fail(500, WITHDRAW_MESSAGES.server);
  }
  return NextResponse.json({ success: true });
}
