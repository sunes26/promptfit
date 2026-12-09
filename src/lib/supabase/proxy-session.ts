import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import type { SupabaseEnv } from "./env";

/** 세션 확인이 이 시간 안에 끝나지 않으면 기다리지 않고 페이지로 넘긴다(Auth 서버 지연이 사이트 전체 지연이 되지 않게). */
const REFRESH_TIMEOUT_MS = 2500;

/** `sb-<프로젝트>-auth-token`(길면 `.0` `.1` 조각). `-code-verifier` 같은 임시 쿠키는 세션이 아니다. */
const SESSION_COOKIE = /^sb-[^=;]*-auth-token(?:\.\d+)?$/;

export function hasSupabaseSessionCookie(cookieNames: readonly string[]): boolean {
  return cookieNames.some((name) => SESSION_COOKIE.test(name));
}

/**
 * Proxy에서 Supabase 세션(토큰)을 갱신하고, 바뀐 쿠키를 응답에 싣는다.
 * 서버 컴포넌트는 쿠키를 쓸 수 없어서 만료된 토큰을 갱신해도 저장되지 않기 때문이다(@supabase/ssr 공식 패턴).
 *
 * - 로그인 쿠키가 없으면 아무것도 하지 않는다(비로그인 요청에는 비용 0).
 * - `getClaims()`는 토큰이 유효하면 서명을 로컬에서 검증해 네트워크를 쓰지 않고, 만료됐을 때만 갱신 요청을 보낸다.
 * - 실패·지연은 삼켜서 페이지 렌더를 막지 않는다. 인증 여부는 각 서버 액션·페이지가 다시 확인한다.
 *
 * `buildResponse`는 호출할 때마다 새 응답(next 또는 rewrite)을 만든다. 쿠키가 바뀌면 요청 쿠키도 같이 갱신해
 * 이어지는 서버 렌더가 새 토큰을 보게 한다.
 */
export async function refreshSupabaseSession(
  request: NextRequest,
  buildResponse: () => NextResponse,
  env: SupabaseEnv | null,
  timeoutMs: number = REFRESH_TIMEOUT_MS,
): Promise<NextResponse> {
  let response = buildResponse();
  if (env === null) return response;
  if (!hasSupabaseSessionCookie(request.cookies.getAll().map((c) => c.name))) return response;

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = buildResponse();
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      supabase.auth.getClaims(),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, timeoutMs);
      }),
    ]);
  } catch {
    // 갱신하지 못해도 페이지는 계속 간다.
  } finally {
    clearTimeout(timer);
  }
  return response;
}
