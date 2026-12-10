import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { CONSENT_COOKIE, CONSENT_COOKIE_PATH, parseConsentCookie } from "@/lib/auth/consent-cookie";
import { isSignupBlocked, safeNextPath } from "@/lib/auth/rules";
import { reportError } from "@/lib/monitoring";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** 로그인 직후 어디로 보낼지: 동의가 끝났으면 next, 아니면 동의 화면(가입 화면에서 받은 동의가 있으면 그것으로 기록). */
async function destinationAfterLogin(
  supabase: SupabaseClient,
  next: string,
  origin: string,
): Promise<{ readonly to: URL; readonly clearCookie: boolean }> {
  const consentPage = new URL(`/signup/consent?next=${encodeURIComponent(next)}`, origin);
  const done = new URL(next, origin);

  const status = await supabase.rpc("my_consent_status");
  if (status.error) {
    reportError(status.error, { where: "auth/callback:consent-status" });
    return { to: consentPage, clearCookie: false };
  }
  if (status.data === true) return { to: done, clearCookie: false };

  const store = await cookies();
  const remembered = parseConsentCookie(store.get(CONSENT_COOKIE)?.value);
  if (!remembered) return { to: consentPage, clearCookie: false };

  const { error } = await supabase.rpc("record_consent", {
    p_over14: true,
    p_terms: true,
    p_privacy: true,
    p_marketing: remembered.marketing,
  });
  if (error) {
    reportError(error, { where: "auth/callback:record-consent" });
    return { to: consentPage, clearCookie: true };
  }
  return { to: done, clearCookie: true };
}

/** 카카오·구글 로그인과 가입 확인 메일 링크가 돌아오는 곳. 받은 코드를 로그인 세션으로 바꾼다. */
export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));

  if (code) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const { to, clearCookie } = await destinationAfterLogin(supabase, next, url.origin);
        const response = NextResponse.redirect(to);
        if (clearCookie) response.cookies.set(CONSENT_COOKIE, "", { path: CONSENT_COOKIE_PATH, maxAge: 0 });
        return response;
      }
      reportError(error, { where: "auth/callback" });
    } catch (e) {
      reportError(e, { where: "auth/callback" });
    }
  }
  // 소셜 가입이 거절되면 code 없이 error_description 이 온다. 원문은 넘기지 않고 구분 값만 넘긴다.
  const reason = isSignupBlocked(url.searchParams.get("error_description")) ? "signup" : "callback";
  return NextResponse.redirect(new URL(`/login?error=${reason}`, url.origin));
}
