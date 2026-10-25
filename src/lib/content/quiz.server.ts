import "server-only";
import { listMdx, readContent } from "./files";
import { lessonSchema } from "./schema";

/** 정답·해설은 이 모듈에서만 읽는다. 클라이언트 번들에 들어가면 빌드가 실패한다(server-only). */
export interface QuizKeyItem {
  answerId: string;
  explanation: string;
}

export function getQuizKey(lessonId: string): Map<string, QuizKeyItem> | undefined {
  for (const rel of listMdx("courses")) {
    const { meta } = readContent(rel, lessonSchema);
    if (meta.id === lessonId) {
      return new Map(meta.quiz.map((q) => [q.id, { answerId: q.answerId, explanation: q.explanation }]));
    }
  }
  return undefined;
}

export interface GradeResult {
  questionId: string;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

export function gradeQuiz(lessonId: string, answers: Record<string, string>): GradeResult[] | undefined {
  const key = getQuizKey(lessonId);
  if (!key) return undefined;
  return [...key.entries()].map(([questionId, k]) => ({
    questionId,
    correct: answers[questionId] === k.answerId,
    correctOptionId: k.answerId,
    explanation: k.explanation,
  }));
}
