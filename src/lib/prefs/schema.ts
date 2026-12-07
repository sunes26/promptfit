import {
  AUDIENCE_IDS,
  PREFS_VERSION,
  TOOL_IDS,
  type AudiencePref,
  type DiagnosticPref,
  type Prefs,
  type ToolPref,
} from "./types";

/*
 * 저장값 검사기. 진도 검사기와 달리 "관대한" 쪽이다: 틀린 필드만 버리고 나머지는 살리며,
 * 어떤 입력에도 던지지 않는다. 선택값은 잃어도 다시 고르면 되기 때문이다.
 */

export const EMPTY_PREFS: Prefs = Object.freeze({ version: PREFS_VERSION });

type Rec = Record<string, unknown>;

function isRecord(v: unknown): v is Rec {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** 예전·외부 표기 "other"는 "etc"로 받아 준다. */
export function parseTool(v: unknown): ToolPref | undefined {
  if (typeof v !== "string") return undefined;
  if (v === "other") return "etc";
  return (TOOL_IDS as readonly string[]).includes(v) ? (v as ToolPref) : undefined;
}

function parseAudience(v: unknown): AudiencePref | undefined {
  return typeof v === "string" && (AUDIENCE_IDS as readonly string[]).includes(v) ? (v as AudiencePref) : undefined;
}

function parseTimestamp(v: unknown): string | undefined {
  if (typeof v !== "string" || v.length > 40) return undefined;
  return Number.isNaN(Date.parse(v)) ? undefined : v;
}

function parseDiagnostic(v: unknown): DiagnosticPref | undefined {
  if (!isRecord(v)) return undefined;
  const at = parseTimestamp(v.at);
  const startLessonId = typeof v.startLessonId === "string" && v.startLessonId !== "" ? v.startLessonId : undefined;
  if (at === undefined || startLessonId === undefined) return undefined;
  const mustSee = Array.isArray(v.mustSee)
    ? v.mustSee.filter((x): x is string => typeof x === "string" && x !== "")
    : [];
  return { at, startLessonId, mustSee };
}

/** 저장값(이미 JSON.parse 한 값)을 Prefs로. 던지지 않는다. */
export function parsePrefs(raw: unknown): Prefs {
  if (!isRecord(raw)) return EMPTY_PREFS;
  const tool = parseTool(raw.tool);
  // 시각은 도구가 있을 때만 의미가 있다.
  const toolAt = tool === undefined ? undefined : parseTimestamp(raw.toolAt);
  const audience = parseAudience(raw.audience);
  const diagnostic = parseDiagnostic(raw.diagnostic);
  return {
    version: PREFS_VERSION,
    ...(tool !== undefined ? { tool } : {}),
    ...(toolAt !== undefined ? { toolAt } : {}),
    ...(audience !== undefined ? { audience } : {}),
    ...(diagnostic !== undefined ? { diagnostic } : {}),
  };
}

/** localStorage 원문(문자열 또는 null)을 Prefs로. JSON이 깨져도 던지지 않는다. */
export function parsePrefsJson(text: string | null): Prefs {
  if (text === null) return EMPTY_PREFS;
  try {
    return parsePrefs(JSON.parse(text));
  } catch {
    return EMPTY_PREFS;
  }
}
