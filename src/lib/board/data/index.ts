import { z } from "@/lib/zod";
import { deepFreeze } from "@/lib/news/data/freeze";
import { boardPostSchema, type BoardPost } from "../schema";
import { CHAT_POSTS } from "./chat";
import { NOTICE_POSTS } from "./notices";
import { PROMPT_POSTS } from "./prompts";
import { QUESTION_POSTS } from "./questions";
import { RICH_PROMPT_POST, RICH_QUESTION_POST } from "./rich";
import { SHOWCASE_POSTS } from "./showcase";
import { TIPS_POSTS } from "./tips";

const SEEDS = [
  ...NOTICE_POSTS,
  ...QUESTION_POSTS,
  RICH_QUESTION_POST,
  ...PROMPT_POSTS,
  RICH_PROMPT_POST,
  ...TIPS_POSTS,
  ...SHOWCASE_POSTS,
  ...CHAT_POSTS,
];

function assertUniqueIds(posts: readonly BoardPost[]): void {
  const ids = posts.map((p) => p.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("[board] 시드 글 id가 중복됩니다.");
  }
}

const parsed = z.array(boardPostSchema).parse(SEEDS);
assertUniqueIds(parsed);

/** zod 검증 후 동결한 전체 시드(id 오름차순). */
export const BOARD_POSTS: readonly BoardPost[] = deepFreeze(
  [...parsed].sort((a, b) => a.id - b.id),
);
