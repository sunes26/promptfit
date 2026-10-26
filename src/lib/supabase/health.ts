import type { SupabaseEnv } from "./env";

export type SupabaseHealth = "ok" | "not_configured" | "error";

const TIMEOUT_MS = 5000;

/**
 * Supabase에 실제로 닿는지 확인한다. Auth 상태 주소를 publishable 키로 부른다.
 * 테이블이 하나도 없어도 동작하고, 키가 틀리면 "error"가 된다.
 */
export async function checkSupabaseHealth(
  env: SupabaseEnv | null,
  fetchImpl: typeof fetch = fetch,
): Promise<SupabaseHealth> {
  if (!env) return "not_configured";

  try {
    const response = await fetchImpl(`${env.url}/auth/v1/health`, {
      headers: { apikey: env.publishableKey },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? "ok" : "error";
  } catch {
    return "error";
  }
}
