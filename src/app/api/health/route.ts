import { connection } from "next/server";
import { reportError } from "@/lib/monitoring";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { checkSupabaseHealth } from "@/lib/supabase/health";

/**
 * 배포 상태 확인용. Supabase 연결 상태만 짧게 알려 주고, 주소·키 같은 세부 정보는 내보내지 않는다.
 * 200 = 정상, 503 = Supabase에 닿지 않음 또는 설정 없음.
 */
export async function GET(): Promise<Response> {
  await connection();

  const supabase = await checkSupabaseHealth(readSupabaseEnv());
  if (supabase === "error") {
    reportError(new Error("Supabase health check failed"), { route: "/api/health" });
  }

  return Response.json(
    { ok: supabase === "ok", supabase },
    {
      status: supabase === "ok" ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
