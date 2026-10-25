import { describe, expect, it } from "vitest";
import { gradeQuiz, getQuizKey } from "@/lib/content/quiz.server";

describe("퀴즈 채점", () => {
  it("정답 키를 읽는다", () => {
    const key = getQuizKey("beginner-03");
    expect(key?.get("q1")?.answerId).toBe("b");
  });

  it("맞은 문항과 틀린 문항을 구분한다", () => {
    const result = gradeQuiz("beginner-03", { q1: "b", q2: "a", q3: "b" });
    expect(result?.map((r) => r.correct)).toEqual([true, false, true]);
    expect(result?.[1].correctOptionId).toBe("b");
  });

  it("없는 강의는 undefined", () => {
    expect(gradeQuiz("nope", {})).toBeUndefined();
  });
});
