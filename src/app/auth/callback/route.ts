import { NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth/rules";
import { reportError } from "@/lib/monitoring";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** 카카오·구글 로그인과 가입 확인 메일 링크가 돌아오는 곳. 받은 코드를 로그인 세션으로 바꾼다. */
export async function GET(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"));

  if (code) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, url.origin));
      reportError(error, { where: "auth/callback" });
    } catch (e) {
      reportError(e, { where: "auth/callback" });
    }
  }
  return NextResponse.redirect(new URL("/login?error=callback", url.origin));
}
