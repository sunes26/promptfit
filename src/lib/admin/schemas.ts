import { z } from "@/lib/zod";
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

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: ADMIN_MESSAGES.invalid }).nullable();

export const saveSettingsSchema = z.object({
  banner: z
    .object({
      enabled: z.boolean(),
      text: z.string().trim().max(200, { error: ADMIN_MESSAGES.invalid }),
      kind: z.enum(["info", "warn", "maintenance"], { error: ADMIN_MESSAGES.invalid }),
      start: dateString,
      end: dateString,
    })
    .refine((v) => !v.enabled || v.text !== "", { message: "배너를 켜려면 문구를 적어 주세요." })
    .refine((v) => !v.start || !v.end || v.start <= v.end, { message: "종료일이 시작일보다 빨라요." }),
  features: z.object({
    board_write: z.boolean(),
    signup: z.boolean(),
    error_reports: z.boolean(),
    course_requests: z.boolean(),
    contact_form: z.boolean(),
  }),
});

export const addBannedWordSchema = z.object({
  pattern: z.string().trim().min(2, { error: "금칙어는 2자 이상이어야 해요." }).max(100, { error: ADMIN_MESSAGES.invalid }),
  mode: z.enum(["block", "flag"], { error: ADMIN_MESSAGES.invalid }),
});

export const removeBannedWordSchema = z.object({ id: z.number().int().positive() });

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
