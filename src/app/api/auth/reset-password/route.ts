import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { isValidEmail } from "@/lib/auth/rules";
import { RESET_LIMITS, RESET_MESSAGES, resetRedirectUrl } from "@/lib/auth/password-reset";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";
import { SITE } from "@/lib/site";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_BODY_CHARS = 1000;

/** 응답에는 입력값을 되돌려 주지 않는다. 고정 문구만 쓴다. */
function fail(status: number, message: string, headers?: Record<string, string>): NextResponse {
  return NextResponse.json({ success: false, error: { message } }, { status, headers });
}

/** IP·이메일 원문은 제한 키에 넣지 않고 해시만 쓴다. */
function hash(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "promptfit";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 32);
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return hash(forwarded || request.headers.get("x-real-ip") || "unknown");
}

async function readEmail(request: Request): Promise<string | undefined> {
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) return undefined;
    const body: unknown = JSON.parse(raw);
    const email = typeof body === "object" && body !== null ? (body as Record<string, unknown>).email : undefined;
    return typeof email === "string" ? email.trim() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 비밀번호 재설정 메일 요청. 계정이 있든 없든, Supabase가 실패하든 같은 성공 응답을 준다
 * (가입 여부를 알아내는 데 쓰지 못하게). 다르게 답하는 경우는 형식 오류(400)와 횟수 제한(429)뿐이다.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const email = await readEmail(request);
  if (email === undefined || !isValidEmail(email)) return fail(400, RESET_MESSAGES.invalidEmail);

  const byIp = await rateLimit(`reset:ip:${clientKey(request)}`, RESET_LIMITS.ip);
  const byEmail = await rateLimit(`reset:email:${hash(email.toLowerCase())}`, RESET_LIMITS.email);
  const blocked = !byIp.ok ? byIp : !byEmail.ok ? byEmail : null;
  if (blocked) return fail(429, RESET_MESSAGES.rateLimited, { "Retry-After": String(blocked.retryAfter) });

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: resetRedirectUrl(SITE.url) });
    if (error) reportError(error, { route: "auth-reset-password" });
  } catch (error) {
    reportError(error, { route: "auth-reset-password" });
  }
  return NextResponse.json({ success: true });
}
