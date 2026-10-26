"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "./env";

/** 브라우저(클라이언트 컴포넌트)용 Supabase 클라이언트. 로그인 세션은 쿠키로 공유한다. */
export function createSupabaseBrowserClient(): SupabaseClient {
  const { url, publishableKey } = requireSupabaseEnv();
  return createBrowserClient(url, publishableKey);
}
