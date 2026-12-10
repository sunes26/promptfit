import { normalizeDays } from "./activity";
import type { BookmarkItem, LastPosition, LessonProgress, ProgressState, TabId } from "./types";

/*
 * 브라우저 저장값 검사기. 진도 저장소는 거의 모든 페이지의 클라이언트 번들에 들어가므로
 * zod 대신 작은 손글씨 검사기를 쓴다. 형식이 틀리면 ProgressParseError를 던진다.
 */
export class ProgressParseError extends Error {
  constructor(path: string) {
    super(`진도 데이터 형식이 올바르지 않아요: ${path}`);
    this.name = "ProgressParseError";
  }
}

type Rec = Record<string, unknown>;

const TABS: readonly TabId[] = ["concept", "example", "practice", "quiz", "today", "check"];
const BOOKMARK_TYPES: readonly BookmarkItem["type"][] = ["lesson", "guide", "prompt"];

function isTab(v: unknown): v is TabId {
  return typeof v === "string" && (TABS as readonly string[]).includes(v);
}

function fail(path: string): never {
  throw new ProgressParseError(path);
}

function obj(v: unknown, path: string): Rec {
  if (typeof v !== "object" || v === null || Array.isArray(v)) fail(path);
  return v as Rec;
}

function str(v: unknown, path: string): string {
  if (typeof v !== "string") fail(path);
  return v;
}

function optStr(v: unknown, path: string): string | undefined {
  return v === undefined ? undefined : str(v, path);
}

function arr(v: unknown, path: string): unknown[] {
  if (!Array.isArray(v)) fail(path);
  return v;
}

function oneOf<T extends string>(v: unknown, options: readonly T[], path: string): T {
  if (typeof v !== "string" || !(options as readonly string[]).includes(v)) fail(path);
  return v as T;
}

function record<T>(v: unknown, path: string, item: (x: unknown, p: string) => T): Record<string, T> {
  const o = obj(v, path);
  return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, item(x, `${path}.${k}`)]));
}

function lastQuiz(v: unknown, path: string): LessonProgress["lastQuiz"] {
  if (v === undefined) return undefined;
  const o = obj(v, path);
  return {
    answers: record(o.answers, `${path}.answers`, str),
    correctIds: arr(o.correctIds, `${path}.correctIds`).map((x, i) => str(x, `${path}.correctIds.${i}`)),
    at: str(o.at, `${path}.at`),
  };
}

/*
 * 규격 v2에서 늘어난 선택 필드는 "모양이 틀리면 그 필드만 버린다".
 * 새 필드 하나가 깨졌다고 사용자의 진도 전체(ProgressParseError)를 잃지 않게 하려는 것이다.
 */
function optSavePoints(v: unknown): string[] | undefined {
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) return undefined;
  return v as string[];
}

function optCheck(v: unknown): LessonProgress["check"] {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return undefined;
  const o = v as Rec;
  if (typeof o.at !== "string") return undefined;
  const flags = (["verified", "safeToUpload", "saved"] as const).flatMap((k) =>
    typeof o[k] === "boolean" ? [[k, o[k] as boolean] as const] : [],
  );
  return { ...Object.fromEntries(flags), at: o.at };
}

function optSelfChecks(v: unknown): Record<string, number> | undefined {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return undefined;
  const entries = Object.entries(v as Rec);
  if (!entries.every(([, n]) => typeof n === "number" && Number.isFinite(n))) return undefined;
  return Object.fromEntries(entries) as Record<string, number>;
}

function lesson(v: unknown, path: string): LessonProgress {
  const o = obj(v, path);
  const quiz = lastQuiz(o.lastQuiz, `${path}.lastQuiz`);
  const passed = optStr(o.quizPassedAt, `${path}.quizPassedAt`);
  const completed = optStr(o.completedAt, `${path}.completedAt`);
  const savePoints = optSavePoints(o.savePoints);
  const check = optCheck(o.check);
  const selfChecks = optSelfChecks(o.selfChecks);
  return {
    lessonId: str(o.lessonId, `${path}.lessonId`),
    courseId: str(o.courseId, `${path}.courseId`),
    // 모르는 탭 값(옛 앱이 미래 값을 읽는 경우)은 버리고 진도는 살린다.
    tabsSeen: arr(o.tabsSeen, `${path}.tabsSeen`).filter(isTab),
    ...(passed !== undefined ? { quizPassedAt: passed } : {}),
    ...(completed !== undefined ? { completedAt: completed } : {}),
    ...(quiz !== undefined ? { lastQuiz: quiz } : {}),
    ...(savePoints !== undefined ? { savePoints } : {}),
    ...(check !== undefined ? { check } : {}),
    ...(selfChecks !== undefined ? { selfChecks } : {}),
  };
}

function position(v: unknown, path: string): LastPosition {
  const o = obj(v, path);
  if (typeof o.order !== "number" || !Number.isFinite(o.order)) fail(`${path}.order`);
  return {
    lessonId: str(o.lessonId, `${path}.lessonId`),
    lessonSlug: str(o.lessonSlug, `${path}.lessonSlug`),
    lessonTitle: str(o.lessonTitle, `${path}.lessonTitle`),
    order: o.order,
    tab: isTab(o.tab) ? o.tab : "concept",
    at: str(o.at, `${path}.at`),
  };
}

function bookmark(v: unknown, path: string): BookmarkItem {
  const o = obj(v, path);
  return {
    type: oneOf(o.type, BOOKMARK_TYPES, `${path}.type`),
    id: str(o.id, `${path}.id`),
    href: str(o.href, `${path}.href`),
    title: str(o.title, `${path}.title`),
    at: str(o.at, `${path}.at`),
  };
}

/** 학습한 날 목록. 배열이 아니면 버리고, 배열이면 올바른 날짜만 남긴다(진도 전체는 살린다). */
function optActiveDays(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  return normalizeDays(v);
}

export function parseProgress(raw: unknown): ProgressState {
  const o = obj(raw, "$");
  if (o.version !== 1) fail("$.version");
  const activeDays = optActiveDays(o.activeDays);
  return {
    version: 1,
    lessons: record(o.lessons, "$.lessons", lesson),
    lastPosition: record(o.lastPosition, "$.lastPosition", position),
    badges: record(o.badges, "$.badges", (x, p) => ({ earnedAt: str(obj(x, p).earnedAt, `${p}.earnedAt`) })),
    waitlist: arr(o.waitlist, "$.waitlist").map((x, i) => str(x, `$.waitlist.${i}`)),
    bookmarks: arr(o.bookmarks, "$.bookmarks").map((x, i) => bookmark(x, `$.bookmarks.${i}`)),
    ...(activeDays !== undefined ? { activeDays } : {}),
  };
}
