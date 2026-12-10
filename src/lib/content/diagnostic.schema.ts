import { z } from "@/lib/zod";
import {
  DIAGNOSTIC_OPEN_RANGE,
  DIAGNOSTIC_QUESTION_COUNT,
  DIAGNOSTIC_UNSURE,
} from "./diagnostic.constants";
import {
  allCorrectnessPatterns,
  pickStart,
  summarizeFacts,
  type DiagnosticRule,
} from "./diagnostic.rules";

export {
  DIAGNOSTIC_MAX_TEXT,
  DIAGNOSTIC_MIN_TEXT,
  DIAGNOSTIC_OPEN_RANGE,
  DIAGNOSTIC_QUESTION_COUNT,
  DIAGNOSTIC_UNSURE,
} from "./diagnostic.constants";

/** 초급 성과 번호(design §2 학습 성과 표). ⑥은 a(건강·법률·돈), b(수상한 문자·전화)로 나뉜다. */
export const BEGINNER_OUTCOMES = [
  "beginner-outcome-1",
  "beginner-outcome-2",
  "beginner-outcome-3",
  "beginner-outcome-4",
  "beginner-outcome-5",
  "beginner-outcome-6a",
  "beginner-outcome-6b",
] as const;

/** 반드시 한 문항 이상 물어야 하는 성과: ③ 검증, ④ 개인정보, ⑥ 안전(a 또는 b). */
export const REQUIRED_OUTCOME_GROUPS: readonly (readonly string[])[] = [
  ["beginner-outcome-3"],
  ["beginner-outcome-4"],
  ["beginner-outcome-6a", "beginner-outcome-6b"],
];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜는 YYYY-MM-DD");
const outcomeId = z.enum(BEGINNER_OUTCOMES);

const optionSchema = z.object({
  id: z.string().min(1).max(20).refine((id) => id !== DIAGNOSTIC_UNSURE, { message: `보기 id "${DIAGNOSTIC_UNSURE}"는 예약어예요` }),
  text: z.string().min(1),
});

const baseQuestion = {
  id: z.string().min(1).max(20),
  measures: z.array(outcomeId).min(1),
  safety: z.boolean(),
  question: z.string().min(8),
  explanation: z.string().min(5),
};

const choiceQuestionSchema = z
  .object({
    ...baseQuestion,
    type: z.literal("choice"),
    options: z.array(optionSchema).min(3).max(5),
    answerId: z.string().min(1),
  })
  .strict()
  .refine((q) => q.options.some((o) => o.id === q.answerId), { message: "answerId가 보기 id 중에 없어요", path: ["answerId"] })
  .refine((q) => new Set(q.options.map((o) => o.id)).size === q.options.length, { message: "보기 id가 겹쳐요", path: ["options"] });

/** 글 속에 있어야 하는 요소 하나. anyOf(포함하는 글자)나 patterns(정규식) 중 하나라도 맞으면 들어 있는 것이다. */
const checkSchema = z
  .object({
    label: z.string().min(2),
    anyOf: z.array(z.string().min(1)).default([]),
    patterns: z.array(z.string().min(1)).default([]),
  })
  .strict()
  .refine((c) => c.anyOf.length + c.patterns.length > 0, { message: "anyOf나 patterns가 하나는 있어야 해요" })
  .refine(
    (c) =>
      c.patterns.every((p) => {
        try {
          new RegExp(p, "u");
          return true;
        } catch {
          return false;
        }
      }),
    { message: "patterns에 정규식이 아닌 값이 있어요", path: ["patterns"] },
  );

const openQuestionSchema = z
  .object({
    ...baseQuestion,
    type: z.literal("open"),
    placeholder: z.string().min(2).optional(),
    checks: z.array(checkSchema).min(2).max(4),
    /** 요소 중 몇 개 이상 들어 있으면 맞힌 것으로 볼지 */
    passAt: z.number().int().min(1),
    modelAnswers: z.array(z.string().min(2)).min(2).max(4),
  })
  .strict()
  .refine((q) => q.passAt <= q.checks.length, { message: "passAt이 checks 수보다 커요", path: ["passAt"] });

const whenSchema = z
  .object({
    score: z
      .tuple([z.number().int().min(0).max(DIAGNOSTIC_QUESTION_COUNT), z.number().int().min(0).max(DIAGNOSTIC_QUESTION_COUNT)])
      .refine(([lo, hi]) => lo <= hi, { message: "score 범위는 [작은 값, 큰 값]이에요" })
      .optional(),
    wrongSafety: z.boolean().optional(),
    openCorrect: z.boolean().optional(),
  })
  .strict();

const startRuleSchema = z.object({ when: whenSchema, start: z.string().min(1) }).strict();
const mustSeeRuleSchema = z.object({ when: whenSchema, mustSee: z.array(z.string().min(1)).min(1) }).strict();
const ruleSchema = z.union([startRuleSchema, mustSeeRuleSchema]);

export const diagnosticSchema = z
  .object({
    /** 이 진단이 추천하는 코스 slug */
    course: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    lastVerified: isoDate,
    questions: z.array(z.discriminatedUnion("type", [choiceQuestionSchema, openQuestionSchema])),
    rules: z.array(ruleSchema).min(2),
  })
  .strict()
  .superRefine((d, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });

    if (d.questions.length !== DIAGNOSTIC_QUESTION_COUNT) {
      issue(["questions"], `문항은 ${DIAGNOSTIC_QUESTION_COUNT}개여야 해요(지금 ${d.questions.length}개)`);
    }
    if (new Set(d.questions.map((q) => q.id)).size !== d.questions.length) issue(["questions"], "문항 id가 겹쳐요");

    const openCount = d.questions.filter((q) => q.type === "open").length;
    if (openCount < DIAGNOSTIC_OPEN_RANGE.min || openCount > DIAGNOSTIC_OPEN_RANGE.max) {
      issue(["questions"], `수행형(open) 문항은 ${DIAGNOSTIC_OPEN_RANGE.min}~${DIAGNOSTIC_OPEN_RANGE.max}개여야 해요(지금 ${openCount}개)`);
    }
    if (!d.questions.some((q) => q.safety)) issue(["questions"], "안전 문항(safety: true)이 1개 이상 있어야 해요");

    const measured = new Set<string>(d.questions.flatMap((q) => q.measures));
    for (const group of REQUIRED_OUTCOME_GROUPS) {
      if (!group.some((o) => measured.has(o))) issue(["questions"], `${group.join(" 또는 ")}를 묻는 문항이 하나는 있어야 해요`);
    }
    // 성과 ③④⑥을 묻는 문항은 안전 문항이다(틀리면 "꼭 보세요"가 뜬다).
    d.questions.forEach((q, i) => {
      const critical = q.measures.some((m) => REQUIRED_OUTCOME_GROUPS.some((g) => g.includes(m)));
      if (critical && !q.safety) issue(["questions", i, "safety"], "성과 ③④⑥을 묻는 문항은 safety: true여야 해요");
    });

    const rules = d.rules as readonly DiagnosticRule[];
    if (!rules.some((r) => "mustSee" in r && r.when.wrongSafety === true)) {
      issue(["rules"], "안전 문항을 틀리면 알려 주는 mustSee 규칙(when.wrongSafety: true)이 있어야 해요");
    }
    if (!rules.some((r) => "start" in r)) issue(["rules"], "추천 시작 강(start) 규칙이 있어야 해요");

    // 어떤 정오 조합이 나와도 시작 강이 정해져야 한다(빈틈 없음).
    if (d.questions.length === DIAGNOSTIC_QUESTION_COUNT) {
      const kinds = d.questions.map((q) => ({ type: q.type, safety: q.safety }));
      const gap = allCorrectnessPatterns(kinds.length).find((p) => pickStart(rules, summarizeFacts(p, kinds)) === undefined);
      if (gap) {
        const facts = summarizeFacts(gap, kinds);
        issue(["rules"], `추천 시작 강이 정해지지 않는 경우가 있어요(맞힌 수 ${facts.score}, 안전 오답 ${facts.wrongSafety}, 수행형 정답 ${facts.openCorrect})`);
      }
    }
  });

export type DiagnosticData = z.infer<typeof diagnosticSchema>;
export type DiagnosticQuestion = DiagnosticData["questions"][number];
export type DiagnosticChoiceQuestion = Extract<DiagnosticQuestion, { type: "choice" }>;
export type DiagnosticOpenQuestion = Extract<DiagnosticQuestion, { type: "open" }>;
export type DiagnosticCheck = DiagnosticOpenQuestion["checks"][number];

/** 규칙이 가리키는 강 id를 모두 모은다(시작 강 + 꼭 볼 강). */
export function referencedLessonIds(data: Pick<DiagnosticData, "rules">): string[] {
  const rules = data.rules as readonly DiagnosticRule[];
  return [...new Set(rules.flatMap((r) => ("start" in r ? [r.start] : [...r.mustSee])))];
}

/** 실제 강 id 목록에 없는 id. 비어 있으면 모든 참조가 맞다. */
export function findUnknownLessonIds(data: Pick<DiagnosticData, "rules">, lessonIds: Iterable<string>): string[] {
  const known = new Set(lessonIds);
  return referencedLessonIds(data).filter((id) => !known.has(id));
}
