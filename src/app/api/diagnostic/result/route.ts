import { createHash } from "node:crypto";
import { z } from "@/lib/zod";
import { DIAGNOSTIC_MAX_TEXT, DIAGNOSTIC_QUESTION_COUNT } from "@/lib/content/diagnostic.schema";
import { getDiagnostic, gradeDiagnostic } from "@/lib/content/diagnostic.server";
import type { DiagnosticResultData } from "@/lib/content/diagnostic.types";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";

const LIMIT = { limit: 20, windowMs: 60_000 } as const;

const bodySchema = z.object({
  // 문항 id → 보기 id("a"·"dk" 등) 또는 수행형 글. 서버는 아무것도 저장하지 않는다.
  answers: z
    .record(z.string().min(1).max(20), z.string().max(DIAGNOSTIC_MAX_TEXT))
    .refine((a) => Object.keys(a).length <= DIAGNOSTIC_QUESTION_COUNT, { message: "답이 너무 많아요." }),
});

type DiagnosticResponse =
  | { success: true; data: DiagnosticResultData }
  | { success: false; error: string };

function json(body: DiagnosticResponse, status: number, headers?: Record<string, string>): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  return createHash("sha256").update(ip).digest("hex");
}

/** 정답·점검 요소·규칙은 이 라우트에서 제출 뒤에만 내려간다. 답과 결과는 서버에 남기지 않는다. */
export async function POST(request: Request): Promise<Response> {
  const limited = await rateLimit(`diagnostic:${clientKey(request)}`, LIMIT);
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
    // 답하지 않은 문항이 있으면 정답을 내려보내지 않는다(빈 제출로 정답만 받아 가는 것을 막는다).
    const missing = getDiagnostic().questions.some((q) => parsed.data.answers[q.id] === undefined);
    if (missing) return json({ success: false, error: "모든 문항에 답해 주세요." }, 400);
    return json({ success: true, data: gradeDiagnostic(parsed.data.answers) }, 200);
  } catch (error) {
    reportError(error, { route: "diagnostic-result" });
    return json({ success: false, error: "결과를 만들지 못했어요. 잠시 뒤에 다시 해 주세요." }, 500);
  }
}
