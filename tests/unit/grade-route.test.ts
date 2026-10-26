import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/quiz/grade/route";
import { resetRateLimit } from "@/lib/rate-limit";

function req(body: unknown, ip = "1.1.1.1", raw = false): Request {
  return new Request("http://localhost/api/quiz/grade", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: raw ? String(body) : JSON.stringify(body),
  });
}

describe("POST /api/quiz/grade", () => {
  beforeEach(resetRateLimit);

  it("채점 결과와 해설을 돌려준다", async () => {
    const res = await POST(req({ lessonId: "beginner-03", answers: { q1: "b", q2: "a", q3: "b" } }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.allCorrect).toBe(false);
    expect(body.data.results[1]).toMatchObject({ questionId: "q2", correct: false, correctOptionId: "b" });
    expect(typeof body.data.results[0].explanation).toBe("string");
  });

  it("답하지 않은 문항이 있으면 정답 없이 400", async () => {
    const res = await POST(req({ lessonId: "beginner-03", answers: { q1: "b" } }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(JSON.stringify(body)).not.toContain("correctOptionId");
  });

  it("모두 맞으면 allCorrect", async () => {
    const first = await (await POST(req({ lessonId: "beginner-03", answers: { q1: "a", q2: "a", q3: "a" } }))).json();
    const answers = Object.fromEntries(
      first.data.results.map((r: { questionId: string; correctOptionId: string }) => [r.questionId, r.correctOptionId]),
    );
    const body = await (await POST(req({ lessonId: "beginner-03", answers }))).json();
    expect(body.data.allCorrect).toBe(true);
  });

  it("없는 강의는 404", async () => {
    expect((await POST(req({ lessonId: "nope", answers: {} }))).status).toBe(404);
  });

  it("잘못된 본문은 400", async () => {
    expect((await POST(req("not json", "2.2.2.2", true))).status).toBe(400);
    expect((await POST(req({ lessonId: "x".repeat(61), answers: {} }))).status).toBe(400);
    expect((await POST(req({ lessonId: "a", answers: { q: "x".repeat(21) } }))).status).toBe(400);
    const six = Object.fromEntries(["a", "b", "c", "d", "e", "f"].map((k) => [k, "a"]));
    expect((await POST(req({ lessonId: "a", answers: six }))).status).toBe(400);
  });

  it("분당 30회를 넘으면 429와 Retry-After", async () => {
    for (let i = 0; i < 30; i += 1) await POST(req({ lessonId: "nope", answers: {} }, "3.3.3.3"));
    const res = await POST(req({ lessonId: "nope", answers: {} }, "3.3.3.3"));
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await POST(req({ lessonId: "nope", answers: {} }, "4.4.4.4"))).status).toBe(404);
  });
});
