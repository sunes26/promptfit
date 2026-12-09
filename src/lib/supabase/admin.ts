import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseEnv } from "./env";

/**
 * 관리자 권한(service_role) Supabase 클라이언트. RLS를 건너뛰므로 서버에서, 사용자 확인을 마친 뒤에만 쓴다.
 * 키는 서버 전용 변수(SUPABASE_SERVICE_ROLE_KEY)로만 읽고 NEXT_PUBLIC_을 붙이지 않는다.
 * 설정이 없으면 null을 돌려준다(호출하는 쪽이 '지금은 처리할 수 없어요'로 답한다).
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  const env = readSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !serviceKey || serviceKey.length < 20) return null;
  return createClient(env.url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
