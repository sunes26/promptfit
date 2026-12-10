"use server";

import { cookies } from "next/headers";
import {
  CONSENT_COOKIE,
  CONSENT_COOKIE_MAX_AGE,
  CONSENT_COOKIE_PATH,
  serializeConsentCookie,
} from "@/lib/auth/consent-cookie";

/**
 * 가입 화면에서 필수 항목에 동의한 채 카카오·구글로 넘어가기 직전에 부른다.
 * 동의 내용을 10분짜리 httpOnly 쿠키로 남기고, /auth/callback 이 로그인 직후 DB에 기록한다.
 */
export async function rememberConsent(marketing: boolean): Promise<void> {
  const store = await cookies();
  store.set(CONSENT_COOKIE, serializeConsentCookie(marketing === true), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: CONSENT_COOKIE_MAX_AGE,
    path: CONSENT_COOKIE_PATH,
  });
}
