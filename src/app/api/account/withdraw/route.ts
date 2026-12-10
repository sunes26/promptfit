import { NextResponse } from "next/server";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";
import { WITHDRAW_CONFIRM_TEXT, WITHDRAW_MESSAGES } from "@/lib/me/withdraw";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const HOUR_MS = 60 * 60 * 1000;

function fail(status: number, message: string, headers?: Record<string, string>): NextResponse {
  return NextResponse.json({ success: false, error: { message } }, { status, headers });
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
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOrigin(request)) return fail(403, WITHDRAW_MESSAGES.forbidden);
  if (!(await readConfirm(request))) return fail(400, WITHDRAW_MESSAGES.confirm);

  let userId: string;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return fail(401, WITHDRAW_MESSAGES.unauthorized);
    userId = data.user.id;
  } catch (error) {
    reportError(error, { route: "account-withdraw", step: "session" });
    return fail(500, WITHDRAW_MESSAGES.server);
  }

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
