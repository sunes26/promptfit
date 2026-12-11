/*
 * 보관함 빈칸 문법. 본문의 {말} 또는 [말]이 빈칸이다.
 * - 가장 안쪽 괄호만 빈칸이다(라벨 안에 { } [ ]가 없다). {{key}}는 안쪽 {key}로 잡힌다.
 * - 빈 괄호, 공백뿐인 괄호, 줄을 넘는 괄호, 60자를 넘는 글, 코드처럼 보이는 글(" ' = ; < > `)은 빈칸이 아니다.
 * - 마크다운 링크·이미지 [텍스트](주소)는 빈칸이 아니다(닫는 ] 바로 뒤에 '('가 오면 링크로 본다).
 * - 같은 라벨은 하나의 빈칸이다. 값은 라벨 기준 객체(blank_values)로 저장한다.
 * 순수 함수만 둔다. 화면·서버가 함께 쓴다.
 */

export interface BlankToken {
  label: string;
  /** 여는 괄호 위치 */
  start: number;
  /** 닫는 괄호 다음 위치 */
  end: number;
  open: "{" | "[";
}

export type BlankValues = Readonly<Record<string, string>>;

export type BlankSegment =
  | { kind: "text"; value: string }
  | { kind: "blank"; label: string; raw: string }
  | { kind: "filled"; label: string; value: string };

export const MAX_BLANK_LABEL = 60;

/** 안쪽 괄호 하나: 여는 괄호 + 괄호·줄바꿈 없는 글 + 같은 짝의 닫는 괄호 */
const TOKEN = /\{([^{}[\]\n]*)\}|\[([^{}[\]\n]*)\]/g;
const CODE_LIKE = /["'`=;<>]/;

function labelOk(label: string): boolean {
  return label !== "" && label.length <= MAX_BLANK_LABEL && !CODE_LIKE.test(label);
}

export function findBlankTokens(text: string): BlankToken[] {
  const tokens: BlankToken[] = [];
  for (const m of text.matchAll(TOKEN)) {
    const start = m.index ?? 0;
    const end = start + m[0].length;
    const isBracket = m[2] !== undefined;
    if (isBracket && text[end] === "(") continue;
    const label = (isBracket ? m[2] : m[1])?.trim() ?? "";
    if (!labelOk(label)) continue;
    tokens.push({ label, start, end, open: isBracket ? "[" : "{" });
  }
  return tokens;
}

/** 빈칸 라벨 목록(같은 라벨은 한 번, 처음 나온 순서). */
export function detectBlanks(text: string): string[] {
  return [...new Set(findBlankTokens(text).map((t) => t.label))];
}

function valueOf(values: BlankValues, label: string): string | null {
  if (!Object.hasOwn(values, label)) return null;
  const value = values[label];
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function segmentBlanks(text: string, values: BlankValues): BlankSegment[] {
  const segments: BlankSegment[] = [];
  let last = 0;
  for (const token of findBlankTokens(text)) {
    if (token.start > last) segments.push({ kind: "text", value: text.slice(last, token.start) });
    const value = valueOf(values, token.label);
    segments.push(
      value === null
        ? { kind: "blank", label: token.label, raw: text.slice(token.start, token.end) }
        : { kind: "filled", label: token.label, value },
    );
    last = token.end;
  }
  if (last < text.length) segments.push({ kind: "text", value: text.slice(last) });
  return segments;
}

/** 값이 있는 빈칸만 바꾼 완성본. 빈 빈칸은 원문 괄호 그대로 남는다. */
export function fillBlanks(text: string, values: BlankValues): string {
  return segmentBlanks(text, values)
    .map((s) => (s.kind === "text" ? s.value : s.kind === "filled" ? s.value : s.raw))
    .join("");
}

/** 아직 값이 없는 라벨(처음 나온 순서). */
export function emptyBlanks(text: string, values: BlankValues): string[] {
  return detectBlanks(text).filter((label) => valueOf(values, label) === null);
}

/** 본문에 남아 있는 라벨의 값만 남긴 새 객체. */
export function pruneBlankValues(text: string, values: BlankValues): Record<string, string> {
  const labels = new Set(detectBlanks(text));
  return Object.fromEntries(Object.entries(values).filter(([label]) => labels.has(label)));
}

export interface TemplateVariableLike {
  key: string;
  label: string;
}

const PLACEHOLDER = /\{\{(\w+)\}\}/g;

function labelFor(key: string, variables: readonly TemplateVariableLike[]): string {
  return variables.find((v) => v.key === key)?.label ?? key;
}

/** 템플릿 원문의 {{key}}를 [변수 라벨]로 바꿔 보관함 본문으로 만든다. */
export function templateToBody(template: string, variables: readonly TemplateVariableLike[]): string {
  return template.replace(PLACEHOLDER, (_m, key: string) => `[${labelFor(key, variables)}]`);
}

/** 템플릿 입력값(key 기준)을 보관함 빈칸 값(라벨 기준)으로 바꾼다. 빈 값·모르는 key는 뺀다. */
export function templateValuesByLabel(
  values: BlankValues,
  variables: readonly TemplateVariableLike[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const v of variables) {
    const value = valueOf(values, v.key);
    if (value !== null) out[v.label] = value;
  }
  return out;
}
