import type { QuizGradeResult } from "@/lib/content/quiz-types";
import { reportError } from "@/lib/monitoring";

export type { ChoiceGradeResult, OpenGradeResult } from "@/lib/content/quiz-types";
export { isOpenResult } from "@/lib/content/quiz-types";

/** 문항 하나의 채점 결과. 객관식(type 없음) 또는 서술·수정형(type: "open"). */
export type QuizQuestionResult = QuizGradeResult;

export interface QuizGradeData {
  results: QuizQuestionResult[];
  /** 객관식 전부 정답 + 서술·수정형 전부 확인 */
  allCorrect: boolean;
}

export type RequestOutcome<T> = { ok: true; data: T } | { ok: false; message: string };

const NETWORK_MESSAGE = "연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요.";

interface GradeEnvelope {
  success: boolean;
  data?: QuizGradeData;
  error?: string;
}

/** 채점 API 호출. 정답은 이 응답으로만 받는다. */
export async function requestGrade(
  lessonId: string,
  answers: Readonly<Record<string, string>>,
): Promise<RequestOutcome<QuizGradeData>> {
  try {
    const res = await fetch("/api/quiz/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, answers }),
    });
    const body = (await res.json()) as GradeEnvelope;
    if (res.ok && body.success && body.data) return { ok: true, data: body.data };
    return { ok: false, message: body.error ?? "채점하지 못했어요. 다시 눌러 주세요." };
  } catch (error) {
    reportError(error, { where: "quiz-grade" });
    return { ok: false, message: NETWORK_MESSAGE };
  }
}

/** 다음에 배우고 싶은 강의 요청. 202면 접수. */
export async function requestCourse(text: string, source: string): Promise<RequestOutcome<null>> {
  try {
    const res = await fetch("/api/course-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, tools: [], source }),
    });
    if (res.ok) return { ok: true, data: null };
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: unknown } };
    const message = body.error?.message;
    if (typeof message === "string" && message) return { ok: false, message };
    return { ok: false, message: "요청을 보내지 못했어요. 다시 눌러 주세요." };
  } catch (error) {
    reportError(error, { where: "course-request" });
    return { ok: false, message: NETWORK_MESSAGE };
  }
}
