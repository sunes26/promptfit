import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 채점 엔진 동작만 검사한다. 실제 강의 문구가 바뀌어도 깨지지 않게 픽스처 코스(qv2)를 쓴다.
const FIXTURE = path.join("tests", "fixtures", "content-quiz-v2");
const LESSON = "fixture-qv2-01"; // q1 정답 a, q2 정답 b

async function load() {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", FIXTURE);
  return import("@/lib/content/quiz.server");
}

beforeEach(() => vi.unstubAllEnvs());
afterEach(() => vi.unstubAllEnvs());

describe("퀴즈 채점", () => {
  it("정답 키를 읽는다", async () => {
    const { getQuizKey } = await load();
    const key = getQuizKey(LESSON);
    expect(key?.get("q1")?.answerId).toBe("a");
    expect(key?.get("q2")?.answerId).toBe("b");
  });

  it("맞은 문항과 틀린 문항을 구분한다", async () => {
    const { gradeQuiz } = await load();
    const result = gradeQuiz(LESSON, { q1: "a", q2: "a" });
    const choices = (result ?? []).flatMap((r) => (r.type === "open" ? [] : [r]));
    expect(choices.map((r) => r.correct)).toEqual([true, false]);
    expect(choices[1].correctOptionId).toBe("b");
    expect(result?.every((r) => r.type === undefined)).toBe(true);
  });

  it("없는 강의는 undefined", async () => {
    const { gradeQuiz } = await load();
    expect(gradeQuiz("nope", {})).toBeUndefined();
  });
});
