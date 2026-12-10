import "server-only";

import { z } from "@/lib/zod";
import { MAX_ACTIVE_DAYS, normalizeDays } from "./activity";
import { MAX_BOOKMARKS } from "./reducers";
import type { ProgressState } from "./types";

/*
 * 계정 저장(/api/progress)에 들어오는 학습 기록 검사기. 브라우저 검사기(schema.ts)보다 엄격하게,
 * 개수·길이 상한을 둔다. 상한을 넘는 기록은 저장하지 않는다(브라우저에는 그대로 남는다).
 */

export const MAX_LESSONS = 1000;
export const MAX_COURSES = 100;
export const MAX_WAITLIST = 100;
export const MAX_SAVE_POINTS = 50;
export const MAX_SELF_CHECKS = 50;
export const MAX_QUIZ_ANSWERS = 50;
/** 요청 본문 상한(바이트). DB 상한(0034, 256KiB)보다 조금 작게 둔다. */
export const MAX_BODY_BYTES = 240 * 1024;

const id = z.string().min(1).max(120);
const at = z.string().min(1).max(40);
const text = z.string().max(300);
const tab = z.enum(["concept", "example", "practice", "quiz", "today", "check"]);

function cappedRecord<T extends z.ZodType>(value: T, max: number) {
  return z.record(id, value).refine((r) => Object.keys(r).length <= max, { message: `최대 ${max}개` });
}

const lesson = z.strictObject({
  lessonId: id,
  courseId: id,
  tabsSeen: z.array(tab).max(6),
  quizPassedAt: at.optional(),
  completedAt: at.optional(),
  lastQuiz: z
    .strictObject({
      answers: cappedRecord(z.string().max(200), MAX_QUIZ_ANSWERS),
      correctIds: z.array(id).max(MAX_QUIZ_ANSWERS),
      at,
    })
    .optional(),
  savePoints: z.array(id).max(MAX_SAVE_POINTS).optional(),
  check: z
    .strictObject({ verified: z.boolean().optional(), safeToUpload: z.boolean().optional(), saved: z.boolean().optional(), at })
    .optional(),
  selfChecks: cappedRecord(z.number().int().min(0).max(1000), MAX_SELF_CHECKS).optional(),
});

const position = z.strictObject({
  lessonId: id,
  lessonSlug: id,
  lessonTitle: text,
  order: z.number().finite(),
  tab,
  at,
});

const bookmark = z.strictObject({
  type: z.enum(["lesson", "guide", "prompt"]),
  id,
  href: z.string().min(1).max(300).startsWith("/"),
  title: text,
  at,
});

export const progressStateSchema = z.strictObject({
  version: z.literal(1),
  lessons: cappedRecord(lesson, MAX_LESSONS),
  lastPosition: cappedRecord(position, MAX_COURSES),
  badges: cappedRecord(z.strictObject({ earnedAt: at }), MAX_COURSES),
  waitlist: z.array(id).max(MAX_WAITLIST),
  bookmarks: z.array(bookmark).max(MAX_BOOKMARKS),
  // 정리(정렬·중복 제거·최근 400개)는 아래 cleanState가 한다. 여기서는 터무니없는 크기만 막는다.
  activeDays: z.array(z.string().max(10)).max(MAX_ACTIVE_DAYS * 2).optional(),
});

/** 검사를 통과한 값에서 lessonId 키 불일치를 바로잡고 학습한 날을 정리한다. */
function cleanState(raw: z.infer<typeof progressStateSchema>): ProgressState {
  const lessons = Object.fromEntries(
    Object.values(raw.lessons).map((l) => [l.lessonId, l] as const),
  ) as ProgressState["lessons"];
  return {
    version: 1,
    lessons,
    lastPosition: raw.lastPosition,
    badges: raw.badges,
    waitlist: [...new Set(raw.waitlist)],
    bookmarks: raw.bookmarks,
    ...(raw.activeDays !== undefined ? { activeDays: normalizeDays(raw.activeDays) } : {}),
  };
}

export const putBodySchema = z.strictObject({
  state: progressStateSchema,
  /** 이 기기가 마지막으로 본 계정 기록 버전. 처음이면 null. */
  baseRevision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable(),
  /** "replace": 기록 지우기처럼 계정 기록을 무조건 이 값으로 바꾼다. */
  mode: z.enum(["sync", "replace"]).default("sync"),
});

export interface PutBody {
  state: ProgressState;
  baseRevision: number | null;
  mode: "sync" | "replace";
}

export function parsePutBody(raw: unknown): PutBody | null {
  const parsed = putBodySchema.safeParse(raw);
  if (!parsed.success) return null;
  return { ...parsed.data, state: cleanState(parsed.data.state) };
}

/** DB에 저장된 값. 형식이 틀리면(옛 값·손상) 빈 기록으로 본다. */
export function parseStoredState(raw: unknown): ProgressState | null {
  const parsed = progressStateSchema.safeParse(raw);
  return parsed.success ? cleanState(parsed.data) : null;
}

function firstEntries<T>(record: Record<string, T>, max: number): Record<string, T> {
  const keys = Object.keys(record);
  return keys.length <= max ? record : Object.fromEntries(keys.sort().slice(0, max).map((k) => [k, record[k]] as const));
}

/**
 * 두 기록을 합치면 각각은 상한 안이어도 합친 결과가 넘칠 수 있다(알림 신청 101개 등). 저장 전에 상한으로 자른다.
 * 넘친 몫은 브라우저에는 남는다. 합친 뒤에도 형식·크기가 맞지 않으면 null.
 */
export function capState(state: ProgressState): ProgressState | null {
  const lessons = Object.fromEntries(
    Object.entries(firstEntries(state.lessons, MAX_LESSONS)).map(([id, l]) => [
      id,
      {
        ...l,
        ...(l.savePoints ? { savePoints: l.savePoints.slice(0, MAX_SAVE_POINTS) } : {}),
        ...(l.selfChecks ? { selfChecks: firstEntries(l.selfChecks, MAX_SELF_CHECKS) } : {}),
      },
    ]),
  );
  const capped: ProgressState = {
    ...state,
    lessons,
    lastPosition: firstEntries(state.lastPosition, MAX_COURSES),
    badges: firstEntries(state.badges, MAX_COURSES),
    waitlist: state.waitlist.slice(0, MAX_WAITLIST),
    bookmarks: state.bookmarks.slice(0, MAX_BOOKMARKS),
  };
  if (!progressStateSchema.safeParse(capped).success) return null;
  if (new TextEncoder().encode(JSON.stringify(capped)).byteLength > MAX_BODY_BYTES) return null;
  return capped;
}
