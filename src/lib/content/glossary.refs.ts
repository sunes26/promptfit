import type { GlossaryTerm } from "./glossary.schema";

/** 본문(MDX)의 `<Term id="…">` 참조와 용어 사전의 강의 참조를 검사하는 순수 함수. 파일을 읽지 않는다. */

/** 코드 펜스와 인라인 코드 안의 예시 태그는 참조로 세지 않는다. */
function stripCode(body: string): string {
  return body.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "").replace(/`[^`\n]*`/g, "");
}

const TERM_TAG = /<Term\b([^>]*)>/g;
const STATIC_ID = /\bid="([^"]+)"/;

/** 본문의 `<Term id="…">` 참조 id 목록(등장 순서, 중복 포함). */
export function extractTermRefs(body: string): string[] {
  const ids: string[] = [];
  for (const m of stripCode(body).matchAll(TERM_TAG)) {
    const id = STATIC_ID.exec(m[1])?.[1];
    if (id) ids.push(id);
  }
  return ids;
}

/** id를 문자열 리터럴로 쓰지 않은 `<Term …>` 태그(예: id={x}, id 없음). 빌드 때 검사할 수 없으므로 금지한다. */
export function findUncheckableTermTags(body: string): string[] {
  const bad: string[] = [];
  for (const m of stripCode(body).matchAll(TERM_TAG)) {
    if (!STATIC_ID.test(m[1])) bad.push(m[0]);
  }
  return bad;
}

/** 한 강의 안에서 두 번 이상 감싼 용어 id. 풀이는 첫 등장에서만 단다(design §4-1). */
export function findRepeatedTermRefs(body: string): string[] {
  const counts = new Map<string, number>();
  for (const id of extractTermRefs(body)) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].filter(([, n]) => n > 1).map(([id]) => id);
}

/** 용어 사전에 없는 id(중복은 한 번만). */
export function findUnknownTermRefs(refs: readonly string[], terms: readonly Pick<GlossaryTerm, "id">[]): string[] {
  const known = new Set(terms.map((t) => t.id));
  return [...new Set(refs)].filter((id) => !known.has(id));
}

export interface GlossaryLessonRef {
  id: string;
  /** 이 강이 대신하는 옛 강 id. 옛 id로 적어 둔 firstLesson도 같은 강으로 본다 */
  legacyIds?: readonly string[];
}

export interface GlossaryRefProblem {
  termId: string;
  reason: "unknown-course" | "unknown-lesson";
  message: string;
}

export interface GlossaryRefOptions {
  /** 지금 있는 강의 */
  lessons: readonly GlossaryLessonRef[];
  /** 있는 코스 slug(숨김 코스 포함). firstLesson의 앞부분이 여기 있어야 한다 */
  courseSlugs: readonly string[];
  /**
   * true면 firstLesson이 실제 강의여야 한다(최종 점검용).
   * false(기본)면 코스만 확인한다 — 원고가 아직 없는 강(중급·고급·전문가 등)을 미리 가리킬 수 있다.
   */
  strict?: boolean;
}

/** firstLesson 참조를 점검한다. 문제가 없으면 빈 배열. */
export function findGlossaryRefProblems(
  terms: readonly Pick<GlossaryTerm, "id" | "firstLesson">[],
  { lessons, courseSlugs, strict = false }: GlossaryRefOptions,
): GlossaryRefProblem[] {
  const courses = new Set(courseSlugs);
  const lessonIds = new Set(lessons.flatMap((l) => [l.id, ...(l.legacyIds ?? [])]));
  const problems: GlossaryRefProblem[] = [];
  for (const t of terms) {
    const courseSlug = t.firstLesson.split("-")[0];
    if (!courses.has(courseSlug)) {
      problems.push({
        termId: t.id,
        reason: "unknown-course",
        message: `${t.id}: firstLesson ${t.firstLesson}의 코스(${courseSlug})가 없어요`,
      });
    } else if (strict && !lessonIds.has(t.firstLesson)) {
      problems.push({
        termId: t.id,
        reason: "unknown-lesson",
        message: `${t.id}: firstLesson ${t.firstLesson}에 해당하는 강의가 없어요`,
      });
    }
  }
  return problems;
}
