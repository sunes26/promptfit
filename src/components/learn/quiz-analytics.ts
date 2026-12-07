import type { AnalyticsParams } from "@/lib/analytics";
import { isOpenResult, type QuizGradeResult } from "@/lib/content/quiz-types";

/**
 * 제출 한 번의 문항별 `quiz_submit` 이벤트 값. 오답률을 문항 단위로 보려고 문항마다 한 건씩 만든다.
 * 키 이름에 name·user 같은 말을 넣지 않는다(analytics.ts의 개인정보 필터가 통째로 버린다).
 * 서술·수정형은 정오를 가리지 않으므로 correct 대신 answered("내 답 확인하기"를 눌렀는가)만 담는다.
 */
export function quizSubmitEvents(lessonId: string, results: readonly QuizGradeResult[]): AnalyticsParams[] {
  return results.map((r): AnalyticsParams =>
    isOpenResult(r)
      ? { lesson_id: lessonId, question_id: r.questionId, kind: "open", answered: r.shown }
      : { lesson_id: lessonId, question_id: r.questionId, kind: "choice", correct: r.correct },
  );
}
