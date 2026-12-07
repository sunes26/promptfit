import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/diagnostic/result/route";
import { allCorrectnessPatterns, pickMustSee, pickStart, summarizeFacts } from "@/lib/content/diagnostic.rules";
import { diagnosticSchema, findUnknownLessonIds, type DiagnosticData } from "@/lib/content/diagnostic.schema";
import { evaluateAnswers, scoreOpen } from "@/lib/content/diagnostic.score";
import {
  buildDiagnosticResult,
  getDiagnostic,
  getDiagnosticLessonIds,
  getPublicDiagnostic,
  joinLessonLabels,
} from "@/lib/content/diagnostic.server";
import { resetRateLimit } from "@/lib/rate-limit";
import type { PublicLesson } from "@/lib/content";

const data = getDiagnostic();
const open = data.questions.find((q) => q.type === "open")!;
const ANSWER_OF = Object.fromEntries(data.questions.map((q) => [q.id, q.type === "choice" ? q.answerId : q.type === "open" ? q.modelAnswers[0] : ""]));
const WRONG = Object.fromEntries(data.questions.map((q) => [q.id, q.type === "choice" ? "dk" : ""]));

function lesson(id: string, order: number, slug: string): PublicLesson {
  return { id, order, slug, course: "beginner", title: `제목 ${order}`, lastVerified: "2026-12-01" } as unknown as PublicLesson;
}
const LESSONS = [
  ["beginner-11", 1, "pick-tool"],
  ["beginner-12", 3, "safety-1"],
  ["beginner-13", 4, "safety-2"],
  ["beginner-03", 6, "be-specific"],
  ["beginner-05", 7, "output-format"],
  ["beginner-09", 13, "hallucination"],
  ["beginner-17", 15, "private-info"],
].map(([id, order, slug]) => lesson(id as string, order as number, slug as string));

/** 문항 id → 맞게/틀리게 고른 답 */
function answersWith(correctIds: readonly string[]): Record<string, string> {
  return Object.fromEntries(data.questions.map((q) => [q.id, correctIds.includes(q.id) ? ANSWER_OF[q.id] : WRONG[q.id]]));
}

describe("진단 데이터 구성", () => {
  it("5문항이고 수행형 1~2개, 안전 문항이 있다", () => {
    expect(data.questions).toHaveLength(5);
    const opens = data.questions.filter((q) => q.type === "open").length;
    expect(opens).toBeGreaterThanOrEqual(1);
    expect(opens).toBeLessThanOrEqual(2);
    expect(data.questions.some((q) => q.safety)).toBe(true);
  });

  it("초급 성과 ③④⑥을 묻는 문항이 각각 있고 모두 안전 문항이다", () => {
    const measured = (o: string) => data.questions.filter((q) => (q.measures as string[]).includes(o));
    expect(measured("beginner-outcome-3").length).toBeGreaterThan(0);
    expect(measured("beginner-outcome-4").length).toBeGreaterThan(0);
    expect(measured("beginner-outcome-6a").length + measured("beginner-outcome-6b").length).toBeGreaterThan(0);
    for (const q of [...measured("beginner-outcome-3"), ...measured("beginner-outcome-4")]) expect(q.safety).toBe(true);
  });

  it("규칙이 가리키는 강 id 형식이 맞고 안전 강 4개를 포함한다", () => {
    expect(pickMustSee(data.rules, { score: 0, wrongSafety: true, openCorrect: false })).toEqual([
      "beginner-12",
      "beginner-13",
      "beginner-09",
      "beginner-17",
    ]);
  });

  it("모든 start/mustSee가 실제 강 id다(원고가 다 들어온 뒤에만 검사)", () => {
    const ids = getDiagnosticLessonIds();
    const ready = ids.length >= 17;
    if (!ready) return; // 새 강(beginner-11~18)이 아직 없다. 원고 이식(C10) 뒤에 켜진다.
    expect(findUnknownLessonIds(data, ids)).toEqual([]);
  });

  it("findUnknownLessonIds는 없는 id를 알려 준다", () => {
    expect(findUnknownLessonIds(data, ["beginner-12"])).toContain("beginner-11");
  });

  it("어떤 정오 조합이든 시작 강이 정해진다", () => {
    const kinds = data.questions.map((q) => ({ type: q.type, safety: q.safety }));
    for (const p of allCorrectnessPatterns(5)) {
      expect(pickStart(data.rules, summarizeFacts(p, kinds))).toBeDefined();
    }
  });

  it("스키마는 문항 수·성과·빈틈을 검사한다", () => {
    const raw = JSON.parse(fs.readFileSync(path.join("content", "diagnostic", "diagnostic.json"), "utf8")) as DiagnosticData;
    expect(diagnosticSchema.safeParse(raw).success).toBe(true);
    expect(diagnosticSchema.safeParse({ ...raw, questions: raw.questions.slice(0, 4) }).success).toBe(false);
    const noOutcome3 = { ...raw, questions: raw.questions.map((q) => ({ ...q, measures: q.measures.filter((m) => m !== "beginner-outcome-3").length ? q.measures.filter((m) => m !== "beginner-outcome-3") : ["beginner-outcome-1"] })) };
    expect(diagnosticSchema.safeParse(noOutcome3).success).toBe(false);
    const gap = { ...raw, rules: raw.rules.filter((r) => !("start" in r && r.start === "beginner-11")) };
    expect(diagnosticSchema.safeParse(gap).success).toBe(false);
    const noMustSee = { ...raw, rules: raw.rules.filter((r) => !("mustSee" in r)) };
    expect(diagnosticSchema.safeParse(noMustSee).success).toBe(false);
    const unsafeCritical = { ...raw, questions: raw.questions.map((q) => (q.id === "d2" ? { ...q, safety: false } : q)) };
    expect(diagnosticSchema.safeParse(unsafeCritical).success).toBe(false);
  });
});

describe("불합격 문구 부재", () => {
  const BANNED = /불합격|탈락|낙제|실격|fail/i;
  const files = [
    "content/diagnostic/diagnostic.json",
    "src/lib/content/diagnostic.server.ts",
    "src/components/learn/DiagnosticForm.tsx",
    "src/components/learn/DiagnosticResultView.tsx",
    "src/components/learn/DiagnosticEntry.tsx",
    "src/app/courses/diagnostic/page.tsx",
  ];
  it.each(files)("%s에 금지 문구가 없다", (f) => {
    expect(fs.readFileSync(f, "utf8")).not.toMatch(BANNED);
  });
});

describe("수행형 채점", () => {
  const q = open as Extract<typeof open, { type: "open" }>;
  it("모범답안은 모두 맞은 것으로 본다", () => {
    for (const m of q.modelAnswers) expect(scoreOpen(q, m).correct).toBe(true);
  });
  it("원래의 막연한 질문·빈 글·짧은 글은 맞지 않다", () => {
    expect(scoreOpen(q, "부모님 생신 선물 추천해 줘").correct).toBe(false);
    expect(scoreOpen(q, "").correct).toBe(false);
    expect(scoreOpen(q, "10만 원").correct).toBe(false);
  });
  it("요소 두 개를 담으면 맞고 하나면 틀린다", () => {
    expect(scoreOpen(q, "어머니 생신 선물을 골라 줘. 예산은 5만 원이야").correct).toBe(true);
    expect(scoreOpen(q, "어머니 생신 선물을 골라 주세요 부탁해요").correct).toBe(false);
  });
});

describe("채점과 추천", () => {
  it("모두 맞히면 안전 안내 없이 7강(beginner-05)부터", () => {
    const r = evaluateAnswers(data, answersWith(data.questions.map((q) => q.id)));
    expect(r.correctCount).toBe(5);
    expect(r.startLessonId).toBe("beginner-05");
    expect(r.mustSeeIds).toEqual([]);
  });

  it("전부 틀리면 1강(beginner-11)부터 + 안전 강 4개", () => {
    const r = evaluateAnswers(data, answersWith([]));
    expect(r.startLessonId).toBe("beginner-11");
    expect(r.mustSeeIds).toHaveLength(4);
  });

  it("안전 문항을 하나만 틀려도 점수와 관계없이 꼭 볼 강이 나온다", () => {
    const r = evaluateAnswers(data, answersWith(["d1", "d2", "d3", "d4"]));
    expect(r.correctCount).toBe(4);
    expect(r.facts.wrongSafety).toBe(true);
    expect(r.mustSeeIds).toContain("beginner-17");
    expect(r.startLessonId).toBe("beginner-05");
  });

  it("안전은 다 맞히고 수행형만 틀리면 6강부터, 꼭 볼 강 없음", () => {
    const r = evaluateAnswers(data, answersWith(["d2", "d3", "d4", "d5"]));
    expect(r.startLessonId).toBe("beginner-03");
    expect(r.mustSeeIds).toEqual([]);
  });

  it("점수 구간 2~3은 6강부터", () => {
    expect(evaluateAnswers(data, answersWith(["d1", "d2"])).startLessonId).toBe("beginner-03");
    expect(evaluateAnswers(data, answersWith(["d2", "d3", "d4"])).startLessonId).toBe("beginner-03");
  });

  it("모르는 보기 id·빠진 답은 틀린 것이다", () => {
    const r = evaluateAnswers(data, { d2: "zzz" });
    expect(r.correctCount).toBe(0);
  });
});

describe("결과 만들기", () => {
  it("추천 문구와 안전 안내가 번호로 나온다", () => {
    const r = buildDiagnosticResult(data, answersWith(["d1", "d2", "d3"]), LESSONS, "초급");
    expect(r.headline).toBe("추천 시작 강: 초급 6강부터");
    expect(r.recommended).toMatchObject({ lessonId: "beginner-03", courseSlug: "beginner", lessonSlug: "be-specific", label: "6강" });
    expect(r.message).toContain("3·4·13·15강은 꼭 보세요");
    expect(r.mustSee.map((l) => l.label)).toEqual(["3강", "4강", "13강", "15강"]);
    expect(r.wrongSafety).toBe(true);
  });

  it("안전을 모두 맞히면 안내 문구가 격려로 바뀌고 mustSee가 비어 있다", () => {
    const r = buildDiagnosticResult(data, answersWith(["d2", "d3", "d4", "d5"]), LESSONS, "초급");
    expect(r.mustSee).toEqual([]);
    expect(r.message).not.toContain("꼭 보세요");
  });

  it("없는 강 id는 건너뛰고, 시작 강은 코스의 첫 강으로 대신한다", () => {
    const r = buildDiagnosticResult(data, answersWith([]), [lesson("beginner-01", 1, "what-is-ai")], "초급");
    expect(r.recommended?.lessonId).toBe("beginner-01");
    expect(r.mustSee).toEqual([]);
    expect(r.message).toContain("안전");
  });

  it("강이 하나도 없으면 recommended는 null", () => {
    const r = buildDiagnosticResult(data, answersWith([]), [], "초급");
    expect(r.recommended).toBeNull();
    expect(r.headline).toContain("찾지 못했어요");
  });

  it("문항별 피드백에 정답과 해설이 들어 있다", () => {
    const r = buildDiagnosticResult(data, answersWith([]), LESSONS, "초급");
    expect(r.items).toHaveLength(5);
    expect(r.items[0]).toMatchObject({ type: "open", correct: false });
    expect(r.items[1]).toMatchObject({ type: "choice", correctOptionId: "c" });
  });

  it("joinLessonLabels", () => {
    expect(joinLessonLabels(["3강", "4강"])).toBe("3·4강");
    expect(joinLessonLabels(["0번 카드", "3강"])).toBe("0번 카드·3강");
  });
});

describe("공개 문항", () => {
  it("정답·점검 요소·규칙·성과·안전 표시가 들어 있지 않다", () => {
    const text = JSON.stringify(getPublicDiagnostic());
    for (const key of ["answerId", "explanation", "checks", "modelAnswers", "rules", "measures", "safety", "mustSee", "anyOf"]) {
      expect(text).not.toContain(`"${key}"`);
    }
    expect(text).not.toContain("모범");
  });
});

describe("POST /api/diagnostic/result", () => {
  beforeEach(() => resetRateLimit());

  function req(body: unknown, ip = "7.7.7.7"): Request {
    return new Request("http://localhost/api/diagnostic/result", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  }

  it("답을 채점해 결과를 내려준다", async () => {
    const res = await POST(req({ answers: answersWith(data.questions.map((q) => q.id)) }));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.correctCount).toBe(5);
    expect(body.data.items).toHaveLength(5);
    expect(body.data.headline).toContain("추천 시작 강");
  });

  it("문항이 빠지면 400이고 정답을 내려주지 않는다", async () => {
    const res = await POST(req({ answers: { d1: "", d2: "a" } }));
    expect(res.status).toBe(400);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain("correctOptionId");
    expect(text).not.toContain("modelAnswers");
  });

  it("형식이 틀리면 400", async () => {
    expect((await POST(req("not json"))).status).toBe(400);
    expect((await POST(req({ answers: { d1: "x".repeat(501) } }))).status).toBe(400);
    expect((await POST(req({ answers: { a: "1", b: "1", c: "1", d: "1", e: "1", f: "1" } }))).status).toBe(400);
    expect((await POST(req({}))).status).toBe(400);
  });

  it("요청이 많으면 429", async () => {
    const body = { answers: answersWith([]) };
    let last = 200;
    for (let i = 0; i < 25; i += 1) last = (await POST(req(body, "8.8.8.8"))).status;
    expect(last).toBe(429);
  });
});

describe("색인", () => {
  it("사이트맵에 /courses/diagnostic이 들어 있다", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const { absoluteUrl } = await import("@/lib/seo/jsonld");
    expect(sitemap().map((e) => e.url)).toContain(absoluteUrl("/courses/diagnostic"));
  });
});
