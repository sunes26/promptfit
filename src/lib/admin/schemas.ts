import { z } from "zod";
import { ADMIN_MESSAGES } from "./errors";

/** 처분 사유: 앞뒤 공백을 걷고 2~500자. DB(clean_reason)와 같은 규칙이다. */
export const reasonSchema = z
  .string({ error: ADMIN_MESSAGES.reason })
  .trim()
  .min(2, ADMIN_MESSAGES.reason)
  .max(500, ADMIN_MESSAGES.reason);

const idSchema = z.coerce.number({ error: ADMIN_MESSAGES.invalid }).int().positive();

export const contentStatusSchema = z.enum(["visible", "hidden", "deleted"], { error: ADMIN_MESSAGES.invalid });
export const targetTypeSchema = z.enum(["post", "comment"], { error: ADMIN_MESSAGES.invalid });

export const setContentStatusSchema = z.object({
  targetType: targetTypeSchema,
  id: idSchema,
  status: contentStatusSchema,
  reason: reasonSchema,
});

export const setPinnedSchema = z.object({
  id: idSchema,
  pinned: z.boolean({ error: ADMIN_MESSAGES.invalid }),
  reason: reasonSchema,
});

export const resolveReportSchema = z.object({
  targetType: targetTypeSchema,
  id: idSchema,
  resolution: z.enum(["resolved", "dismissed"], { error: ADMIN_MESSAGES.invalid }),
  note: reasonSchema,
});

const userIdSchema = z.string({ error: ADMIN_MESSAGES.invalid }).uuid(ADMIN_MESSAGES.invalid);

export const applySanctionSchema = z
  .object({
    userId: userIdSchema,
    kind: z.enum(["warn", "write_ban"], { error: ADMIN_MESSAGES.invalid }),
    days: z.coerce.number().int().optional(),
    reason: reasonSchema,
  })
  .refine((v) => v.kind === "warn" || [0, 1, 3, 7, 30].includes(v.days ?? -1), {
    message: ADMIN_MESSAGES.invalid,
    path: ["days"],
  });

export const setRoleSchema = z.object({
  userId: userIdSchema,
  role: z.enum(["member", "moderator", "admin"], { error: ADMIN_MESSAGES.invalid }),
  reason: reasonSchema,
});

export const liftBanSchema = z.object({ userId: userIdSchema, reason: reasonSchema });

const NOTE_MAX = 500;

/** 수신함 상태: 종류마다 허용값이 다르다. DB가 한 번 더 막는다. */
const INBOX_STATUS = {
  error_report: ["new", "triaged", "fixed", "wontfix", "duplicate"],
  course_request: ["new", "planned", "done", "rejected", "duplicate"],
  contact: ["new", "in_progress", "done", "spam"],
} as const;

export const setInboxStatusSchema = z
  .object({
    kind: z.enum(["error_report", "course_request", "contact"], { error: ADMIN_MESSAGES.invalid }),
    id: idSchema,
    status: z.string({ error: ADMIN_MESSAGES.invalid }),
    note: z.string().trim().max(NOTE_MAX, ADMIN_MESSAGES.invalid).optional(),
  })
  .refine((v) => (INBOX_STATUS[v.kind] as readonly string[]).includes(v.status), {
    message: ADMIN_MESSAGES.invalid,
    path: ["status"],
  });

export type SetContentStatusInput = z.infer<typeof setContentStatusSchema>;
export type SetInboxStatusInput = z.infer<typeof setInboxStatusSchema>;

/** 목록 쿼리 파라미터(URL). 알 수 없는 값은 기본값으로 떨어뜨린다. */
export function parsePage(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
}

export function pickOne<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}
