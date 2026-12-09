import {
  SEED_REFERENCE_NOW,
  getAdjacentPosts,
  getBoardPost,
  getCategoryCounts,
  getPopularThisWeek,
  getUnansweredQuestions,
  queryBoardPosts,
} from "../query";
import { ANONYMOUS_VIEWER } from "../viewer";
import type { BoardRepository } from "./types";

export interface SeedBoardRepositoryOptions {
  /** '최근 7일' 판정 기준 시각('YYYY-MM-DDTHH:mm', KST). 기본은 시드 데이터 기준 시각. */
  readonly now?: string;
}

/** 시드 데이터(src/lib/board/data)를 감싼 저장소. Supabase가 설정되지 않은 환경과 테스트에서 쓴다. */
export function createSeedBoardRepository(options: SeedBoardRepositoryOptions = {}): BoardRepository {
  const now = options.now ?? SEED_REFERENCE_NOW;
  return {
    kind: "seed",
    queryPosts: async (query) => queryBoardPosts(query),
    getCategoryCounts: async () => getCategoryCounts(),
    getPost: async (id) => getBoardPost(id),
    getAdjacentPosts: async (id) => getAdjacentPosts(id),
    getPopularThisWeek: async (limit) => getPopularThisWeek(limit, now),
    getUnansweredQuestions: async (limit) => getUnansweredQuestions(limit),
    getViewerState: async () => ANONYMOUS_VIEWER,
  };
}

export const seedBoardRepository: BoardRepository = createSeedBoardRepository();
