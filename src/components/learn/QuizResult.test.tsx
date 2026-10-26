import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuizResult } from "./QuizResult";

afterEach(cleanup);

const questions = [
  {
    id: "q1",
    question: "첫 문제",
    options: [
      { id: "a", text: "가" },
      { id: "b", text: "나" },
    ],
  },
  {
    id: "q2",
    question: "둘째 문제",
    options: [
      { id: "a", text: "다" },
      { id: "b", text: "라" },
    ],
  },
];
const answers = { q1: "b", q2: "a" };
const results = [
  { questionId: "q1", correct: true, correctOptionId: "b", explanation: "나가 맞아요." },
  { questionId: "q2", correct: false, correctOptionId: "b", explanation: "라가 맞아요." },
];

function setup() {
  const onRetryWrong = vi.fn();
  const onReviewConcept = vi.fn();
  render(
    <QuizResult
      lessonId="l1"
      questions={questions}
      answers={answers}
      results={results}
      onRetryWrong={onRetryWrong}
      onReviewConcept={onReviewConcept}
    />,
  );
  return { onRetryWrong, onReviewConcept };
}

describe("QuizResult", () => {
  it("맞은 문항 수를 알려 준다", () => {
    setup();
    expect(screen.getByRole("status")).toHaveTextContent("2문항 중 1문항 맞았어요");
  });

  it("정답·오답 표시와 해설 라벨을 보여 준다", () => {
    setup();
    expect(screen.getAllByText("정답")).toHaveLength(2);
    expect(screen.getAllByText("오답")).toHaveLength(1);
    expect(screen.getByText("해설")).toBeInTheDocument();
    expect(screen.getByText("왜 틀렸나요")).toBeInTheDocument();
    const wrongCard = screen.getByText("둘째 문제").closest("section") as HTMLElement;
    expect(within(wrongCard).getByRole("radio", { name: /다/ })).toHaveAttribute("aria-checked", "true");
    expect(within(wrongCard).getByRole("radio", { name: /라/ })).toHaveAttribute("aria-checked", "false");
  });

  it("버튼 콜백을 부른다", () => {
    const { onRetryWrong, onReviewConcept } = setup();
    fireEvent.click(screen.getByRole("button", { name: "틀린 문제 다시 풀기" }));
    fireEvent.click(screen.getByRole("button", { name: "개념 다시 보기" }));
    expect(onRetryWrong).toHaveBeenCalledOnce();
    expect(onReviewConcept).toHaveBeenCalledOnce();
  });

  it("모두 맞으면 틀린 문제 다시 풀기 버튼이 없다", () => {
    render(
      <QuizResult
        lessonId="l1"
        questions={questions}
        answers={{ q1: "b", q2: "b" }}
        results={results.map((r) => ({ ...r, correct: true }))}
        onRetryWrong={vi.fn()}
        onReviewConcept={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: "틀린 문제 다시 풀기" })).toBeNull();
  });

  it("로그인 전 저장 안내를 보여 준다", () => {
    setup();
    expect(screen.getByText(/이 브라우저에 저장돼요/)).toBeInTheDocument();
  });
});
