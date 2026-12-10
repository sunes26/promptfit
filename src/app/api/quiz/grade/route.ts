import { createHash } from "node:crypto";
import { z } from "@/lib/zod";
import { resolveFactTokens } from "@/lib/content/facts";
import { gradeQuiz, isQuizPassed, type GradeResult } from "@/lib/content/quiz.server";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";

const MAX_ANSWERS = 5;
const LIMIT = { limit: 30, windowMs: 60_000 } as const;

const bodySchema = z.object({
  lessonId: z.string().min(1).max(60),
  answers: z
    .record(z.string().min(1).max(20), z.string().min(1).max(20))
    .refine((a) => Object.keys(a).length <= MAX_ANSWERS, { message: "답은 5개까지예요." }),
});

export interface GradeResponseData {
  results: GradeResult[];
  allCorrect: boolean;
}

type GradeResponse =
  | { success: true; data: GradeResponseData }
  | { success: false; error: string };

function json(body: GradeResponse, status: number, headers?: Record<string, string>): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(ip).digest("hex");
}

/** 정답·해설은 이 라우트에서 제출 뒤에만 내려간다. */
export async function POST(request: Request): Promise<Response> {
  const limited = await rateLimit(`quiz:${clientKey(request)}`, LIMIT);
  if (!limited.ok) {
    return json({ success: false, error: "요청이 너무 많아요. 잠시 뒤에 다시 해 주세요." }, 429, {
      "Retry-After": String(limited.retryAfter),
    });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ success: false, error: "요청 형식이 올바르지 않아요." }, 400);
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return json({ success: false, error: "요청 형식이 올바르지 않아요." }, 400);
  }

  try {
    const results = gradeQuiz(parsed.data.lessonId, parsed.data.answers, resolveFactTokens);
    if (!results) return json({ success: false, error: "강의를 찾을 수 없어요." }, 404);
    // 답하지 않은 문항이 있으면 정답을 내려보내지 않는다(빈 제출로 정답만 받아 가는 것을 막는다).
    if (results.some((r) => parsed.data.answers[r.questionId] === undefined)) {
      return json({ success: false, error: "모든 문항에 답해 주세요." }, 400);
    }
    return json({ success: true, data: { results, allCorrect: isQuizPassed(results) } }, 200);
  } catch (error) {
    reportError(error, { route: "quiz-grade" });
    return json({ success: false, error: "채점하지 못했어요. 잠시 뒤에 다시 해 주세요." }, 500);
  }
}
