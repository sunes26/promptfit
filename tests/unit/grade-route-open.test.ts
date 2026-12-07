import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const FIXTURE = path.join("tests", "fixtures", "content-quiz-v2");

function req(body: unknown, ip = "9.9.9.9"): Request {
  return new Request("http://localhost/api/quiz/grade", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

async function load() {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", FIXTURE);
  const route = await import("@/app/api/quiz/grade/route");
  const server = await import("@/lib/content/quiz.server");
  const limit = await import("@/lib/rate-limit");
  limit.resetRateLimit();
  return { POST: route.POST, gradeQuiz: server.gradeQuiz, getQuizKey: server.getQuizKey };
}

beforeEach(() => vi.unstubAllEnvs());
afterEach(() => vi.unstubAllEnvs());

describe("서술·수정형 채점", () => {
  it("shown이면 체크 요소·모범답안을 내려주고 통과로 본다", async () => {
    const { POST } = await load();
    const res = await POST(req({ lessonId: "fixture-qv2-02", answers: { q1: "a", q2: "b", q3: "shown" } }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.allCorrect).toBe(true);
    const open = body.data.results[2];
    expect(open).toMatchObject({ type: "open", questionId: "q3", shown: true });
    expect(open.checks).toHaveLength(2);
    expect(open.modelAnswers).toHaveLength(2);
    expect(open).not.toHaveProperty("correct");
  });

  it("객관식 결과 모양은 규격 v1 때와 같다(type 없음)", async () => {
    const { POST } = await load();
    const body = await (await POST(req({ lessonId: "fixture-qv2-02", answers: { q1: "b", q2: "b", q3: "shown" } }))).json();
    expect(body.data.results[0]).toEqual({
      questionId: "q1",
      correct: false,
      correctOptionId: "a",
      explanation: "가가 정답이에요. 번호는 119예요.",
    });
    expect(body.data.allCorrect).toBe(false);
  });

  it("서술형 답이 빠지면 아무것도 내려주지 않고 400", async () => {
    const { POST } = await load();
    const res = await POST(req({ lessonId: "fixture-qv2-02", answers: { q1: "a", q2: "b" } }));
    expect(res.status).toBe(400);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain("모범답안");
    expect(text).not.toContain("correctOptionId");
  });

  it("shown이 아닌 값이면 모범답안 없이 미통과", async () => {
    const { POST } = await load();
    const body = await (await POST(req({ lessonId: "fixture-qv2-02", answers: { q1: "a", q2: "b", q3: "x" } }))).json();
    expect(body.data.allCorrect).toBe(false);
    expect(body.data.results[2]).toMatchObject({ shown: false, checks: [], modelAnswers: [] });
    expect(JSON.stringify(body)).not.toContain("모범답안");
  });

  it("MAX_ANSWERS(5)는 그대로다", async () => {
    const { POST } = await load();
    const six = Object.fromEntries(["a", "b", "c", "d", "e", "f"].map((k) => [k, "a"]));
    expect((await POST(req({ lessonId: "fixture-qv2-02", answers: six }))).status).toBe(400);
  });

  it("{{fact:}} 토큰은 주어진 치환기로 해설·체크 요소·모범답안에서 바뀐다", async () => {
    const { gradeQuiz } = await load();
    const results = gradeQuiz("fixture-qv2-02", { q1: "a", q2: "b", q3: "shown" }, (t) =>
      t.replace(/\{\{fact:([^}]+)\}\}/g, (_, id: string) => `[${id}]`),
    );
    expect(results?.[0]).toMatchObject({ explanation: "가가 정답이에요. 번호는 [emergency.119]예요." });
    const open = results?.[2];
    expect(open && open.type === "open" ? open.checks[1] : "").toBe("형식이 들어갔다 [format.rule]");
  });

  it("getQuizKey는 객관식만 돌려준다", async () => {
    const { getQuizKey } = await load();
    expect([...(getQuizKey("fixture-qv2-02")?.keys() ?? [])]).toEqual(["q1", "q2"]);
  });

  it("classic 강의 채점은 그대로다", async () => {
    const { POST } = await load();
    const body = await (await POST(req({ lessonId: "fixture-qv2-01", answers: { q1: "a", q2: "b" } }))).json();
    expect(body.data.allCorrect).toBe(true);
    expect(body.data.results.every((r: { type?: string }) => r.type === undefined)).toBe(true);
  });
});
