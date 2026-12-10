import { z } from "@/lib/zod";

import {
  BOARD_CATEGORIES,
  BOARD_CATEGORY_IDS,
  BOARD_SORTS,
  BOARD_SORT_IDS,
  type BoardCategoryId,
  type BoardPostCategory,
  type BoardSort,
} from "./categories";

// 분류·정렬 목록은 zod가 없는 categories.ts에 있다(클라이언트 번들에 스키마가 함께 들어가지 않게). 기존 import 경로를 위해 다시 내보낸다.
export { BOARD_CATEGORIES, BOARD_SORTS };
export type { BoardCategoryId, BoardPostCategory, BoardSort };

export const boardCategoryIdSchema = z.enum(BOARD_CATEGORY_IDS);
export const boardSortSchema = z.enum(BOARD_SORT_IDS);

const isoDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/); // 예: 2026-12-09T09:41 (KST 기준 표기)

export const boardCommentSchema = z.object({
  id: z.number().int().positive(),
  author: z.string().min(1),
  /** 글쓴이 본인 댓글이면 true → '글쓴이' 태그 */
  isPostAuthor: z.boolean().default(false),
  /** 작성자가 운영진(서버 역할 moderator·admin)이면 true → '운영진' 배지. 닉네임으로 판단하지 않는다. 없으면 배지 없음 */
  isStaff: z.boolean().optional(),
  postedAt: isoDateTime,
  body: z.array(z.string()).min(1),
  likes: z.number().int().min(0).default(0),
  /** 대댓글이면 부모 댓글 id. 한 단계만 허용 */
  replyTo: z.number().int().positive().optional(),
  /** 작성자 계정 id. 화면에는 보이지 않고 '내 댓글' 판정에만 쓴다(시드는 없음) */
  authorId: z.string().min(1).optional(),
});
export type BoardComment = z.infer<typeof boardCommentSchema>;

export const boardPostSchema = z.object({
  id: z.number().int().positive(),
  category: z.union([boardCategoryIdSchema, z.literal("notice")]),
  title: z.string().min(1).max(120),
  author: z.string().min(1),
  /** 작성자가 운영진(서버 역할 moderator·admin)이면 true → '운영진' 배지. 닉네임으로 판단하지 않는다. 없으면 배지 없음 */
  isStaff: z.boolean().optional(),
  postedAt: isoDateTime,
  /** 작성자가 제목·본문을 고친 시각(KST 표기). 한 번도 안 고쳤으면 없음 */
  editedAt: isoDateTime.optional(),
  /** 작성자 계정 id. 화면에는 보이지 않고 '내 글' 판정에만 쓴다(시드는 없음) */
  authorId: z.string().min(1).optional(),
  views: z.number().int().min(0),
  likes: z.number().int().min(0),
  /** 목록에 보이는 댓글 수. 시드에 댓글 본문이 없어도 이 숫자는 유지한다(상세는 comments 길이와 일치시킬 것) */
  commentCount: z.number().int().min(0),
  body: z.array(z.string()).min(1),
  /** DB에 저장된 본문 원문(줄바꿈·들여쓰기 보존). 상세의 서식 해석에 쓴다. 시드는 없음 */
  bodyRaw: z.string().optional(),
  /** 본문 뒤에 붙는 프롬프트 블록(왼쪽 파란 막대) */
  promptBlock: z.string().optional(),
  comments: z.array(boardCommentSchema).default([]),
});
export type BoardPost = z.infer<typeof boardPostSchema>;
