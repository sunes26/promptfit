import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeParams, track, type AnalyticsEvent } from "@/lib/analytics";
import { quizSubmitEvents } from "@/components/learn/quiz-analytics";

describe("sanitizeParams", () => {
  it("drops keys that look like personal data", () => {
    const result = sanitizeParams({
      email: "a@b.com",
      user_nickname: "펜",
      displayName: "홍길동",
      phone_number: "010",
      lesson: "intro-01",
      score: 3,
    });
    expect(result).toEqual({ lesson: "intro-01", score: 3 });
  });

  it("truncates long strings to 100 characters", () => {
    const result = sanitizeParams({ query: "가".repeat(250), short: "ok" });
    expect(result.query).toHaveLength(100);
    expect(result.short).toBe("ok");
  });

  it("does not mutate the input", () => {
    const input = { email: "a@b.com", tool: "claude" };
    sanitizeParams(input);
    expect(input).toEqual({ email: "a@b.com", tool: "claude" });
  });
});

describe("track", () => {
  afterEach(() => {
    delete window.gtag;
  });

  it("is a no-op when gtag is missing", () => {
    expect(() => track("prompt_copy", { slug: "x" })).not.toThrow();
  });

  it("sends a sanitized event through gtag", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    track("search", { query: "a".repeat(150), email: "a@b.com", results: 4 });
    expect(gtag).toHaveBeenCalledTimes(1);
    const [command, name, params] = gtag.mock.calls[0] as [string, string, Record<string, unknown>];
    expect(command).toBe("event");
    expect(name).toBe("search");
    expect(params).toEqual({ query: "a".repeat(100), results: 4 });
  });

  it("sends the event without params when none are given", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    track("sign_up");
    expect(gtag).toHaveBeenCalledWith("event", "sign_up", undefined);
  });
});

describe("curriculum v2 events", () => {
  afterEach(() => {
    delete window.gtag;
  });

  it("sends every event the 첫 4주 계측 plan lists", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    const events: AnalyticsEvent[] = [
      "lesson_start",
      "savepoint_reach",
      "check3_saved",
      "selfcheck_done",
      "tool_select",
      "diag_start",
      "diag_result",
      "log3_submit",
    ];
    for (const name of events) track(name, { lesson_id: "beginner-02" });
    expect(gtag.mock.calls.map((c) => c[1])).toEqual(events);
  });

  it("keeps question_id and lesson_id (no PII-looking key names)", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    track("quiz_submit", { lesson_id: "beginner-02", question_id: "q1", kind: "choice", correct: false });
    expect(gtag.mock.calls[0][2]).toEqual({ lesson_id: "beginner-02", question_id: "q1", kind: "choice", correct: false });
  });
});

describe("quizSubmitEvents", () => {
  const results = [
    { questionId: "q1", correct: true, correctOptionId: "a", explanation: "ok" },
    { type: "choice" as const, questionId: "q2", correct: false, correctOptionId: "b", explanation: "ok" },
    { type: "open" as const, questionId: "q3", shown: true, checks: [], modelAnswers: [] },
    { type: "open" as const, questionId: "q4", shown: false, checks: [], modelAnswers: [] },
  ];

  it("makes one event per question with the question id", () => {
    expect(quizSubmitEvents("L1", results)).toEqual([
      { lesson_id: "L1", question_id: "q1", kind: "choice", correct: true },
      { lesson_id: "L1", question_id: "q2", kind: "choice", correct: false },
      { lesson_id: "L1", question_id: "q3", kind: "open", answered: true },
      { lesson_id: "L1", question_id: "q4", kind: "open", answered: false },
    ]);
  });

  it("survives the PII filter untouched", () => {
    for (const params of quizSubmitEvents("L1", results)) expect(sanitizeParams(params)).toEqual(params);
  });

  it("is empty for no results", () => {
    expect(quizSubmitEvents("L1", [])).toEqual([]);
  });
});
