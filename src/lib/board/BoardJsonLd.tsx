import { readSupabaseEnv } from "@/lib/supabase/env";
import { boardPostJsonLd, serializeBoardJsonLd } from "./jsonld";
import type { BoardPost } from "./schema";

/**
 * 글 상세의 JSON-LD 스크립트. 시드(예시) 글은 noindex이므로 구조화 데이터도 내보내지 않는다.
 */
export function BoardJsonLd({ post }: { post: BoardPost }) {
  if (readSupabaseEnv() === null) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeBoardJsonLd(boardPostJsonLd(post)) }}
    />
  );
}
