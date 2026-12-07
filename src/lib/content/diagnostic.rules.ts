/**
 * 레벨 진단의 규칙 계산. 순수 함수라서 스키마 검사(내용 검증)와 서버 채점이 같은 코드를 쓴다.
 * 규칙 데이터는 content/diagnostic/diagnostic.json 에 있고, 이 파일은 그 모양만 안다.
 */

/** 규칙이 맞는지 보는 조건. 적은 항목은 모두 맞아야 한다(빈 조건은 항상 맞는다). */
export interface RuleWhen {
  /** 맞힌 문항 수 범위(양 끝 포함) */
  score?: readonly [number, number];
  /** 안전 문항(safety: true) 중 하나라도 틀렸는가 */
  wrongSafety?: boolean;
  /** 수행형(open) 문항을 모두 맞혔는가. 수행형이 없으면 항상 true */
  openCorrect?: boolean;
}

export interface StartRule {
  when: RuleWhen;
  /** 추천 시작 강 id */
  start: string;
}

export interface MustSeeRule {
  when: RuleWhen;
  /** 점수와 상관없이 꼭 보라고 알릴 강 id */
  mustSee: readonly string[];
}

export type DiagnosticRule = StartRule | MustSeeRule;

export interface RuleFacts {
  score: number;
  wrongSafety: boolean;
  openCorrect: boolean;
}

export interface QuestionKind {
  type: "choice" | "open";
  safety: boolean;
}

export const isStartRule = (rule: DiagnosticRule): rule is StartRule => "start" in rule;
export const isMustSeeRule = (rule: DiagnosticRule): rule is MustSeeRule => "mustSee" in rule;

/** 문항별 정오(correct[i]가 questions[i])를 규칙이 보는 값으로 줄인다. */
export function summarizeFacts(correct: readonly boolean[], questions: readonly QuestionKind[]): RuleFacts {
  return {
    score: correct.filter(Boolean).length,
    wrongSafety: questions.some((q, i) => q.safety && !correct[i]),
    openCorrect: questions.every((q, i) => q.type !== "open" || correct[i] === true),
  };
}

export function matchesWhen(when: RuleWhen, facts: RuleFacts): boolean {
  if (when.score !== undefined && (facts.score < when.score[0] || facts.score > when.score[1])) return false;
  if (when.wrongSafety !== undefined && when.wrongSafety !== facts.wrongSafety) return false;
  if (when.openCorrect !== undefined && when.openCorrect !== facts.openCorrect) return false;
  return true;
}

/** 위에서부터 처음 맞는 시작 규칙의 강 id. 맞는 규칙이 없으면 undefined. */
export function pickStart(rules: readonly DiagnosticRule[], facts: RuleFacts): string | undefined {
  return rules.filter(isStartRule).find((r) => matchesWhen(r.when, facts))?.start;
}

/** 맞는 모든 "꼭 보세요" 규칙의 강 id(중복 없이, 적힌 순서대로). */
export function pickMustSee(rules: readonly DiagnosticRule[], facts: RuleFacts): string[] {
  const ids = rules.filter(isMustSeeRule).filter((r) => matchesWhen(r.when, facts)).flatMap((r) => r.mustSee);
  return [...new Set(ids)];
}

/** 가능한 모든 정오 조합(2^n). 규칙이 빈틈없는지 검사할 때 쓴다. */
export function allCorrectnessPatterns(count: number): boolean[][] {
  return Array.from({ length: 2 ** count }, (_, mask) => Array.from({ length: count }, (_, i) => (mask & (1 << i)) !== 0));
}
