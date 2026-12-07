import { isOpenQuestion, OPEN_SHOWN } from "@/lib/content/quiz-types";
import type { QuizQuestionResult } from "./quizClient";
import { isOpenResult } from "./quizClient";

/** 서술·수정형에 대한 이 화면 안의 입력. 서버로도, 저장소로도 보내지 않는다(확인했다는 표시만 보낸다). */
export interface OpenDraft {
  text: string;
  /** "보기에서 골라도 돼요"로 고른 보기 id */
  choiceId?: string;
  /** "내 답 확인하기"를 눌렀는가. 말로만 답해도 누를 수 있다. */
  confirmed: boolean;
}

export type OpenDrafts = Readonly<Record<string, OpenDraft>>;
export type Answers = Readonly<Record<string, string>>;

interface QuestionLike {
  id: string;
  type?: string;
}

export const EMPTY_DRAFT: OpenDraft = { text: "", confirmed: false };

/** 객관식은 보기를 골랐을 때, 서술·수정형은 "내 답 확인하기"를 눌렀을 때 답한 것으로 본다. */
export function isAnswered(q: QuestionLike, answers: Answers, drafts: OpenDrafts): boolean {
  return isOpenQuestion(q) ? drafts[q.id]?.confirmed === true : answers[q.id] !== undefined;
}

export function allAnswered(questions: readonly QuestionLike[], answers: Answers, drafts: OpenDrafts): boolean {
  return questions.every((q) => isAnswered(q, answers, drafts));
}

/** 채점 요청 본문. 서술·수정형의 글은 보내지 않고 "shown"만 보낸다. */
export function buildPayload(
  questions: readonly QuestionLike[],
  answers: Answers,
  drafts: OpenDrafts,
): Record<string, string> {
  return Object.fromEntries(
    questions.flatMap((q): [string, string][] => {
      if (isOpenQuestion(q)) return drafts[q.id]?.confirmed ? [[q.id, OPEN_SHOWN]] : [];
      const picked = answers[q.id];
      return picked === undefined ? [] : [[q.id, picked]];
    }),
  );
}

export interface ResultCounts {
  choiceTotal: number;
  choiceCorrect: number;
  openTotal: number;
}

export function countResults(results: readonly QuizQuestionResult[]): ResultCounts {
  const open = results.filter(isOpenResult);
  const choice = results.filter((r) => !isOpenResult(r));
  return {
    choiceTotal: choice.length,
    choiceCorrect: choice.filter((r) => !isOpenResult(r) && r.correct).length,
    openTotal: open.length,
  };
}
