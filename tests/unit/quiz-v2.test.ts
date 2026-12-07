import { afterEach, describe, expect, it, vi } from "vitest";
import { listMdx, readContent } from "@/lib/content/files";
import { isQuizPassed } from "@/lib/content/quiz-types";
import { checkReviewOf, lessonSchema, quizQuestionSchema } from "@/lib/content/schema";

const choice = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  question: `객관식 ${id} 질문이에요`,
  options: [
    { id: "a", text: "가" },
    { id: "b", text: "나" },
  ],
  answerId: "a",
  explanation: "가가 정답이에요.",
  ...extra,
});

const open = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: "open",
  question: `서술형 ${id} 질문이에요`,
  checks: ["목적이 들어갔다", "형식이 들어갔다"],
  modelAnswers: ["모범답안 하나", "모범답안 둘"],
  ...extra,
});

const BASE = {
  id: "beginner-99",
  slug: "quiz-lesson",
  title: "퀴즈 강의",
  description: "퀴즈 규격을 시험하는 강의 프런트매터예요. 테스트에서만 써요.",
  tools: ["chatgpt"],
  level: "초급",
  lastVerified: "2026-12-01",
  status: "approved",
  course: "beginner",
  order: 5,
  minutes: 15,
  outcomes: ["하나"],
};
const V2 = { ...BASE, layout: "v2", readMinutes: 5, practiceMinutes: 10 };

const issuesOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => `${i.path.join(".")}: ${i.message}`);

describe("퀴즈 문항 스키마", () => {
  it("type이 없는 옛 문항은 choice로 읽는다", () => {
    const q = quizQuestionSchema.parse(choice("q1"));
    expect(q.type).toBe("choice");
  });

  it("open 문항을 읽고 choices 기본값은 빈 배열이다", () => {
    const q = quizQuestionSchema.parse(open("q3"));
    expect(q.type).toBe("open");
    if (q.type === "open") expect(q.choices).toEqual([]);
  });

  it("open: checks는 2~3개, modelAnswers는 2개 이상, choices는 4개까지", () => {
    expect(quizQuestionSchema.safeParse(open("q", { checks: ["하나만 있어요"] })).success).toBe(false);
    expect(quizQuestionSchema.safeParse(open("q", { checks: ["가나", "다라", "마바", "사아"] })).success).toBe(false);
    expect(quizQuestionSchema.safeParse(open("q", { modelAnswers: ["하나만 있어요"] })).success).toBe(false);
    const five = Array.from({ length: 5 }, (_, i) => ({ id: `c${i}`, text: "보기" }));
    expect(quizQuestionSchema.safeParse(open("q", { choices: five })).success).toBe(false);
    expect(quizQuestionSchema.safeParse(open("q", { choices: five.slice(0, 4) })).success).toBe(true);
  });

  it("open: 보기 id가 겹치면 실패한다", () => {
    const dup = [
      { id: "a", text: "가" },
      { id: "a", text: "나" },
    ];
    expect(quizQuestionSchema.safeParse(open("q", { choices: dup })).success).toBe(false);
  });

  it("모르는 type은 실패한다", () => {
    expect(quizQuestionSchema.safeParse({ ...open("q"), type: "essay" }).success).toBe(false);
  });

  it("문제·보기에는 {{fact:}}를 쓸 수 없고 해설·모범답안에는 쓸 수 있다", () => {
    expect(quizQuestionSchema.safeParse(choice("q", { question: "번호는 {{fact:emergency.119}}일까요?" })).success).toBe(false);
    expect(
      quizQuestionSchema.safeParse(choice("q", { options: [{ id: "a", text: "{{fact:x}}" }, { id: "b", text: "나" }] })).success,
    ).toBe(false);
    expect(quizQuestionSchema.safeParse(choice("q", { explanation: "정답은 {{fact:emergency.119}}예요." })).success).toBe(true);
    expect(quizQuestionSchema.safeParse(open("q", { modelAnswers: ["{{fact:a.b}} 하나", "둘이에요"] })).success).toBe(true);
    expect(quizQuestionSchema.safeParse(open("q", { question: "{{fact:a.b}}는 무엇인가요?" })).success).toBe(false);
  });
});

describe("강의 퀴즈 규칙", () => {
  it("v2: 객관식 2 + 서술형 1 통과, 객관식이 하나도 없으면 실패", () => {
    expect(lessonSchema.safeParse({ ...V2, quiz: [choice("q1"), choice("q2"), open("q3")] }).success).toBe(true);
    expect(issuesOf(lessonSchema.safeParse({ ...V2, quiz: [open("q1"), open("q2"), open("q3")] }))).toContain(
      "quiz: v2 강의의 퀴즈에는 객관식(choice)이 1문항 이상 있어야 해요",
    );
  });

  it("classic: 서술형 문항은 쓸 수 없다", () => {
    expect(issuesOf(lessonSchema.safeParse({ ...BASE, quiz: [choice("q1"), open("q2")] }))).toContain(
      "quiz: 서술·수정형(type: open) 문항은 v2 강의에서만 쓸 수 있어요",
    );
  });

  it("classic: 객관식 2~3문항은 그대로 통과한다(type 없이도)", () => {
    expect(lessonSchema.safeParse({ ...BASE, quiz: [choice("q1"), choice("q2")] }).success).toBe(true);
    expect(lessonSchema.safeParse({ ...BASE, quiz: [choice("q1"), choice("q2"), choice("q3"), choice("q4")] }).success).toBe(false);
  });

  it("문항 id가 겹치면 실패한다", () => {
    expect(issuesOf(lessonSchema.safeParse({ ...BASE, quiz: [choice("q1"), choice("q1")] }))).toContain(
      "quiz: 퀴즈 문항 id가 겹쳐요",
    );
  });

  it("reviewOf가 자기 자신이면 실패한다", () => {
    const r = lessonSchema.safeParse({ ...BASE, quiz: [choice("q1", { reviewOf: BASE.id }), choice("q2")] });
    expect(issuesOf(r).join()).toContain("reviewOf가 자기 자신이에요");
  });
});

describe("checkReviewOf", () => {
  const lessons = [
    { id: "c-01", course: "c", order: 1, quiz: [{ id: "q1" }] },
    { id: "c-02", course: "c", order: 2, quiz: [{ id: "q1", reviewOf: "c-01" }] },
    { id: "d-01", course: "d", order: 1, quiz: [{ id: "q1" }] },
  ];

  it("같은 코스의 앞 강의를 가리키면 통과한다", () => {
    expect(checkReviewOf(lessons)).toEqual([]);
  });

  it("없는 강의·다른 코스·뒤 강의는 오류다", () => {
    const bad = [
      ...lessons,
      { id: "c-03", course: "c", order: 3, quiz: [{ id: "q1", reviewOf: "nope" }] },
      { id: "c-04", course: "c", order: 4, quiz: [{ id: "q1", reviewOf: "d-01" }] },
      { id: "c-00", course: "c", order: 0, quiz: [{ id: "q1", reviewOf: "c-02" }] },
    ];
    const errors = checkReviewOf(bad);
    expect(errors).toHaveLength(3);
    expect(errors[0]).toContain("강의가 없어요");
    expect(errors[1]).toContain("다른 코스");
    expect(errors[2]).toContain("앞 순서");
  });
});

describe("실제 콘텐츠의 퀴즈", () => {
  it("모든 강의의 reviewOf가 같은 코스의 앞 강의를 가리킨다", () => {
    const lessons = listMdx("courses").map((rel) => readContent(rel, lessonSchema).meta);
    expect(checkReviewOf(lessons)).toEqual([]);
  });

  it("규격 v1 강의(classic)에는 서술형이 없다", () => {
    const classic = listMdx("courses")
      .map((rel) => readContent(rel, lessonSchema).meta)
      .filter((l) => l.layout === "classic");
    for (const l of classic) expect(l.quiz.every((q) => q.type === "choice")).toBe(true);
  });
});

describe("isQuizPassed", () => {
  const ok = { questionId: "q1", correct: true, correctOptionId: "a", explanation: "해설이에요" };
  const open = { type: "open" as const, questionId: "q3", shown: true, checks: [], modelAnswers: [] };

  it("객관식 전부 정답 + 서술형 확인이면 통과", () => {
    expect(isQuizPassed([ok, open])).toBe(true);
  });
  it("서술형을 확인하지 않았으면 통과하지 못한다", () => {
    expect(isQuizPassed([ok, { ...open, shown: false }])).toBe(false);
  });
  it("객관식이 틀리면 통과하지 못한다", () => {
    expect(isQuizPassed([{ ...ok, correct: false }, open])).toBe(false);
  });
  it("서술형의 체크 개수는 통과와 무관하다(정오 판정 없음)", () => {
    expect(isQuizPassed([ok, { ...open, checks: [] }])).toBe(true);
  });
  it("빈 결과는 통과가 아니다", () => {
    expect(isQuizPassed([])).toBe(false);
  });
});

afterEach(() => vi.unstubAllEnvs());
