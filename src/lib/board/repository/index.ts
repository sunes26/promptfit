import { io } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readSupabaseEnv } from "@/lib/supabase/env";
import type { SupabaseClient } from "@supabase/supabase-js";
import { seedBoardRepository } from "./seed";
import { createSupabaseBoardRepository } from "./supabase";
import type { BoardRepository } from "./types";

export type { BoardRepository } from "./types";

/**
 * 게시판 읽기 저장소를 고른다. Supabase 환경 변수가 없으면 시드, 있으면 Supabase.
 * 요청(렌더) 하나에서 한 번 부르고 같은 값을 넘겨 쓴다. 서버 클라이언트는 처음 필요할 때 한 번만 만든다.
 */
export function getBoardRepository(): BoardRepository {
  if (readSupabaseEnv() === null) return seedBoardRepository;
  let client: Promise<SupabaseClient> | undefined;
  return createSupabaseBoardRepository(() => {
    client ??= openRequestClient();
    return client;
  });
}

/**
 * DB 읽기와 현재 시각 읽기는 프리렌더에 들어가면 안 되므로 먼저 io()로 요청 시점까지 기다린다.
 * (Partial Prefetching에서는 쿠키가 프리렌더 중에도 풀려서, 그 뒤의 fetch가 중단되거나 Date.now()가 오류가 된다.)
 */
async function openRequestClient(): Promise<SupabaseClient> {
  await io();
  return createSupabaseServerClient();
}
