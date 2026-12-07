import type { Fact } from "./facts.schema";

/** 본문(MDX)·퀴즈 문자열에서 Fact 참조를 찾고 검사하는 순수 함수. 파일을 읽지 않는다. */

/** 코드 펜스와 인라인 코드 안의 예시 태그는 참조로 세지 않는다. */
function stripCode(body: string): string {
  return body.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "").replace(/`[^`\n]*`/g, "");
}

const FACT_TAG = /<Fact\b([^>]*)>/g;
const STATIC_ID = /\bid="([^"]+)"/;
const TOKEN = /\{\{fact:([^}\s]+)\}\}/g;

/** 본문의 `<Fact id="…" />` 참조 id 목록(등장 순서, 중복 포함). */
export function extractFactRefs(body: string): string[] {
  const ids: string[] = [];
  for (const m of stripCode(body).matchAll(FACT_TAG)) {
    const id = STATIC_ID.exec(m[1])?.[1];
    if (id) ids.push(id);
  }
  return ids;
}

/** id를 문자열 리터럴로 쓰지 않은 `<Fact …>` 태그(예: id={x}, id 없음). 빌드 때 검사할 수 없으므로 금지한다. */
export function findUncheckableFactTags(body: string): string[] {
  const bad: string[] = [];
  for (const m of stripCode(body).matchAll(FACT_TAG)) {
    if (!STATIC_ID.test(m[1])) bad.push(m[0]);
  }
  return bad;
}

/** 퀴즈 해설용 `{{fact:id}}` 토큰의 id 목록. */
export function extractFactTokenRefs(text: string): string[] {
  return [...text.matchAll(TOKEN)].map((m) => m[1]);
}

export interface FactRefProblem {
  id: string;
  reason: "unknown" | "low-confidence";
  message: string;
}

/** 참조 id 목록을 Fact 목록과 대조한다. 없는 id, 신뢰도 L이면 문제로 돌려준다(중복 id는 한 번만). */
export function validateFactRefs(refs: readonly string[], facts: readonly Fact[]): FactRefProblem[] {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const problems: FactRefProblem[] = [];
  for (const id of new Set(refs)) {
    const fact = byId.get(id);
    if (!fact) {
      problems.push({ id, reason: "unknown", message: `없는 Fact id: ${id}` });
    } else if (fact.confidence === "L") {
      problems.push({ id, reason: "low-confidence", message: `신뢰도 L이라 본문에서 쓸 수 없는 Fact: ${id}` });
    }
  }
  return problems;
}
