import { parseBoardPostId } from "@/components/board/detail/post-id";
import { getBoardPost } from "./query";
import type { SupabaseEnv } from "@/lib/supabase/env";

const TIMEOUT_MS = 2000;

interface Options {
  /** Supabase 접속 정보. null이면 시드에서 찾는다 */
  readonly env: SupabaseEnv | null;
  readonly fetchImpl?: typeof fetch;
}

/**
 * Proxy가 `/board/<id>`를 렌더 전에 404로 돌려보낼지 정하려고 글이 있는지만 묻는다(글 내용은 가져오지 않는다).
 * 페이지 안의 notFound()는 Cache Components에서 첫 응답(200) 뒤에 실행되어 상태 코드를 못 바꾼다.
 * 확인하지 못한 경우(DB 오류·시간 초과)는 true로 두어 페이지가 판단하게 한다 — 장애가 404로 굳지 않게.
 */
export async function boardPostExists(rawId: string, { env, fetchImpl = fetch }: Options): Promise<boolean> {
  const id = parseBoardPostId(rawId);
  if (id === undefined) return false;
  if (env === null) return getBoardPost(id) !== undefined;

  try {
    const response = await fetchImpl(
      `${env.url}/rest/v1/board_posts?select=id&id=eq.${id}&status=eq.visible&limit=1`,
      {
        headers: { apikey: env.publishableKey },
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) return true;
    const rows: unknown = await response.json();
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return true;
  }
}
