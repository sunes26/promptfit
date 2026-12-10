import { z } from "@/lib/zod";
import { failure } from "./action-errors";
import type { ActionFailure } from "./action-types";

export const COMMENT_BODY_MAX = 2000;
export const REPORT_DETAIL_MAX = 300;

export const REPORT_REASONS = ["spam", "abuse", "inappropriate", "privacy", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: "스팸·광고",
  abuse: "욕설·비방",
  inappropriate: "부적절한 내용",
  privacy: "개인정보 노출",
  other: "기타",
};

const idSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export const targetIdSchema = idSchema;

export const createCommentSchema = z.object({
  postId: idSchema,
  parentId: idSchema.optional(),
  body: z
    .string()
    .trim()
    .min(1, "댓글 내용을 적어 주세요.")
    .max(COMMENT_BODY_MAX, `댓글은 ${COMMENT_BODY_MAX.toLocaleString("ko-KR")}자까지 적을 수 있어요.`),
});

export const reportSchema = z.object({
  targetType: z.enum(["post", "comment"]),
  targetId: idSchema,
  reason: z.enum(REPORT_REASONS, { message: "신고 사유를 골라 주세요." }),
  detail: z
    .string()
    .trim()
    .max(REPORT_DETAIL_MAX, `자세한 내용은 ${REPORT_DETAIL_MAX}자까지 적을 수 있어요.`)
    .optional(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type ReportInput = z.infer<typeof reportSchema>;

export type Parsed<T> = { readonly ok: true; readonly data: T } | ActionFailure;

/** 서버 액션 입력은 어떤 값이든 올 수 있으므로 스키마로 거른다. 실패하면 첫 문제의 안내 문구를 쓴다. */
export function parseInput<T>(schema: z.ZodType<T>, input: unknown): Parsed<T> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  return failure("invalid", result.error.issues[0]?.message ?? "입력한 내용을 다시 확인해 주세요.");
}
