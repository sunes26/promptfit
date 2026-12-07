/**
 * 퀴즈 공개 모양과 채점 응답 모양. 서버·클라이언트가 함께 쓰므로 `server-only`를 쓰지 않는다.
 * 정답·모범답안 원본은 여기에 없고 `quiz.server.ts`만 읽는다.
 */

/** 서술·수정형 문항에서 "내 답 확인하기"를 눌렀다는 표시. 채점 요청의 answers 값으로 보낸다. */
export const OPEN_SHOWN = "shown";

export interface PublicQuizOption {
  id: string;
  text: string;
}

/** 객관식. 정답·해설은 없다. */
export interface PublicChoiceQuestion {
  id: string;
  type: "choice";
  question: string;
  options: PublicQuizOption[];
  /** 이전 강의 문항을 되묻는 복습 문항이면 그 강의 id */
  reviewOf?: string;
}

/** 서술·수정형. 보기(choices)는 "보기에서 골라도 돼요"용 선택지일 뿐 정답이 없다. */
export interface PublicOpenQuestion {
  id: string;
  type: "open";
  question: string;
  choices: PublicQuizOption[];
}

export type PublicQuizQuestion = PublicChoiceQuestion | PublicOpenQuestion;

/** 객관식 채점 결과. 규격 v1 때와 같은 모양이다(type 없음). */
export interface ChoiceGradeResult {
  type?: "choice";
  questionId: string;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

/** 서술·수정형 결과. 정오 판정은 하지 않고, "확인했는지"만 본다. */
export interface OpenGradeResult {
  type: "open";
  questionId: string;
  /** "내 답 확인하기"를 눌렀는가. false면 checks·modelAnswers는 비어 있다. */
  shown: boolean;
  /** 자가 점검용 "반드시 들어갈 요소" */
  checks: string[];
  modelAnswers: string[];
  explanation?: string;
}

export type QuizGradeResult = ChoiceGradeResult | OpenGradeResult;

export function isOpenResult(r: QuizGradeResult): r is OpenGradeResult {
  return r.type === "open";
}

export function isOpenQuestion(q: { type?: string }): boolean {
  return q.type === "open";
}

/** 통과 규칙: 객관식은 전부 정답, 서술·수정형은 한 번 확인했으면 된다(정오 판정 없음). */
export function isQuizPassed(results: readonly QuizGradeResult[]): boolean {
  return results.length > 0 && results.every((r) => (isOpenResult(r) ? r.shown : r.correct));
}
