import { DIAGNOSTIC_MIN_TEXT, DIAGNOSTIC_UNSURE } from "./diagnostic.constants";
import {
  type DiagnosticData,
  type DiagnosticOpenQuestion,
  type DiagnosticQuestion,
} from "./diagnostic.schema";
import { pickMustSee, pickStart, summarizeFacts, type RuleFacts } from "./diagnostic.rules";

/** 문항 하나의 채점. open이면 점검 요소별 결과(checks)가 들어 있다. */
export interface ItemScore {
  question: DiagnosticQuestion;
  correct: boolean;
  checks?: { label: string; hit: boolean }[];
}

export interface DiagnosticEvaluation {
  items: ItemScore[];
  facts: RuleFacts;
  correctCount: number;
  /** 규칙이 정한 시작 강 id (스키마가 빈틈을 막으므로 보통 있다) */
  startLessonId: string | undefined;
  mustSeeIds: string[];
}

/** 글을 비교하기 좋게 다듬는다: 유니코드 정규화·소문자·공백 한 칸. */
function normalize(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

/** 수행형 답이 점검 요소를 얼마나 담았는지. 글이 너무 짧으면 맞힌 것으로 세지 않는다. */
export function scoreOpen(question: DiagnosticOpenQuestion, text: string): { correct: boolean; checks: { label: string; hit: boolean }[] } {
  const body = normalize(text);
  const checks = question.checks.map((c) => ({
    label: c.label,
    hit:
      body.length >= DIAGNOSTIC_MIN_TEXT &&
      (c.anyOf.some((s) => body.includes(normalize(s))) || c.patterns.some((p) => new RegExp(p, "u").test(body))),
  }));
  const hits = checks.filter((c) => c.hit).length;
  return { correct: body.length >= DIAGNOSTIC_MIN_TEXT && hits >= question.passAt, checks };
}

function scoreItem(question: DiagnosticQuestion, raw: string | undefined): ItemScore {
  if (question.type === "open") {
    const { correct, checks } = scoreOpen(question, raw ?? "");
    return { question, correct, checks };
  }
  // 모르는 보기·"잘 모르겠어요"·빈 값은 모두 틀린 것으로 센다.
  const correct = raw !== undefined && raw !== DIAGNOSTIC_UNSURE && raw === question.answerId;
  return { question, correct };
}

/** 답(문항 id → 보기 id 또는 글)을 채점하고 규칙으로 시작 강·꼭 볼 강을 정한다. 상태를 저장하지 않는다. */
export function evaluateAnswers(data: DiagnosticData, answers: Readonly<Record<string, string>>): DiagnosticEvaluation {
  const items = data.questions.map((q) => scoreItem(q, answers[q.id]));
  const kinds = data.questions.map((q) => ({ type: q.type, safety: q.safety }));
  const facts = summarizeFacts(items.map((i) => i.correct), kinds);
  return {
    items,
    facts,
    correctCount: facts.score,
    startLessonId: pickStart(data.rules, facts),
    mustSeeIds: pickMustSee(data.rules, facts),
  };
}
