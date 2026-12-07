import "server-only";
import { listMdx, readContent } from "./files";
import { getLessons } from "./index";
import { isQuizPassed, OPEN_SHOWN, type QuizGradeResult } from "./quiz-types";
import { lessonSchema, type LessonMeta } from "./schema";

export { isQuizPassed };
export type GradeResult = QuizGradeResult;
export type { ChoiceGradeResult, OpenGradeResult } from "./quiz-types";

/** 정답·해설은 이 모듈에서만 읽는다. 클라이언트 번들에 들어가면 빌드가 실패한다(server-only). */
export interface QuizKeyItem {
  answerId: string;
  explanation: string;
}

/** 문자열 치환기. `{{fact:id}}` 토큰을 응답 직전에 값으로 바꾸는 데 쓴다(기본은 그대로). */
export type TextResolver = (text: string) => string;

const keep: TextResolver = (text) => text;

/** 공개된 강의(숨김 코스·draft 제외)의 퀴즈만 채점한다. 비공개 강의의 정답이 id 추측으로 새지 않게 한다. */
function loadQuiz(lessonId: string): LessonMeta["quiz"] | undefined {
  if (!getLessons().some((l) => l.id === lessonId)) return undefined;
  for (const rel of listMdx("courses")) {
    const { meta } = readContent(rel, lessonSchema);
    if (meta.id === lessonId) return meta.quiz;
  }
  return undefined;
}

/** 객관식 문항의 정답 키만 돌려준다(규격 v1 때와 같다). */
export function getQuizKey(lessonId: string): Map<string, QuizKeyItem> | undefined {
  const quiz = loadQuiz(lessonId);
  if (!quiz) return undefined;
  return new Map(
    quiz.flatMap((q) => (q.type === "open" ? [] : [[q.id, { answerId: q.answerId, explanation: q.explanation }] as const])),
  );
}

/**
 * 문항 순서대로 채점한다.
 * - 객관식: 고른 보기와 정답을 비교한다.
 * - 서술·수정형: answers[id]가 "shown"일 때만 체크 요소·모범답안을 내려준다(정오 판정 없음).
 */
export function gradeQuiz(
  lessonId: string,
  answers: Record<string, string>,
  resolveText: TextResolver = keep,
): GradeResult[] | undefined {
  const quiz = loadQuiz(lessonId);
  if (!quiz) return undefined;
  return quiz.map((q): GradeResult => {
    if (q.type === "open") {
      const shown = answers[q.id] === OPEN_SHOWN;
      return {
        type: "open",
        questionId: q.id,
        shown,
        checks: shown ? q.checks.map(resolveText) : [],
        modelAnswers: shown ? q.modelAnswers.map(resolveText) : [],
        ...(shown && q.explanation ? { explanation: resolveText(q.explanation) } : {}),
      };
    }
    return {
      questionId: q.id,
      correct: answers[q.id] === q.answerId,
      correctOptionId: q.answerId,
      explanation: resolveText(q.explanation),
    };
  });
}
