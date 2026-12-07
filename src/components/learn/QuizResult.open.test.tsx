import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuizResult } from "./QuizResult";
import type { QuizPanelQuestion } from "./QuizPanel";

afterEach(cleanup);

const questions: QuizPanelQuestion[] = [
  { id: "q1", question: "객관식이에요", options: [{ id: "a", text: "가" }, { id: "b", text: "나" }] },
  { id: "q2", type: "open", question: "서술형이에요", choices: [] },
];
const results = [
  { questionId: "q1", correct: false, correctOptionId: "a", explanation: "가가 맞아요." },
  {
    type: "open" as const,
    questionId: "q2",
    shown: true,
    checks: ["요소 하나", "요소 둘"],
    modelAnswers: ["모범 하나", "모범 둘"],
    explanation: "덧붙이는 설명이에요.",
  },
];

function setup(onSelfCheck = vi.fn()) {
  render(
    <QuizResult
      lessonId="l1"
      questions={questions}
      answers={{ q1: "b" }}
      results={results}
      onRetryWrong={vi.fn()}
      onReviewConcept={vi.fn()}
      mine={{ q2: "내가 쓴 글" }}
      savedSelfChecks={{ q2: 1 }}
      onSelfCheck={onSelfCheck}
    />,
  );
  return onSelfCheck;
}

describe("QuizResult 서술·수정형", () => {
  it("객관식 점수와 생각해 보기를 따로 센다", () => {
    setup();
    expect(screen.getByRole("status")).toHaveTextContent("객관식 1문항 중 0문항 맞았어요 · 생각해 보기 1개 확인했어요");
    expect(screen.getByRole("button", { name: "틀린 문제 다시 풀기" })).toBeInTheDocument();
  });

  it("모범답안 2개와 내 답, 체크 요소를 보여 준다", () => {
    setup();
    expect(screen.getByText("모범 하나")).toBeInTheDocument();
    expect(screen.getByText("모범 둘")).toBeInTheDocument();
    expect(screen.getByText("내가 쓴 글")).toBeInTheDocument();
    expect(screen.getByText("덧붙이는 설명이에요.")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.getByText(/지난번에는 2개 중 1개/)).toBeInTheDocument();
  });

  it("체크하면 개수를 알려 주고 안내한다", () => {
    const onSelfCheck = setup();
    fireEvent.click(screen.getByLabelText("요소 하나"));
    expect(onSelfCheck).toHaveBeenCalledWith("q2", 1);
    fireEvent.click(screen.getByLabelText("요소 둘"));
    expect(onSelfCheck).toHaveBeenLastCalledWith("q2", 2);
    expect(screen.getByText("2개 중 2개 들어 있어요. 점수에는 들어가지 않아요.")).toBeInTheDocument();
  });
});
