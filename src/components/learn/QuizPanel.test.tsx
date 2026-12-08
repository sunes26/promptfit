import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { QuizGradeData } from "./quizClient";

const requestGrade = vi.fn();
vi.mock("./quizClient", async (orig) => ({
  ...(await orig<typeof import("./quizClient")>()),
  requestGrade: (...args: unknown[]) => requestGrade(...args),
  requestCourse: vi.fn(),
}));

import { progressStore } from "@/lib/progress";
import { QuizPanel, type QuizGradingContext, type QuizPanelQuestion } from "./QuizPanel";

const grading: QuizGradingContext = {
  courseId: "c1",
  courseSlug: "c1",
  courseTitle: "코스",
  lesson: { id: "l1", slug: "lesson-1", title: "강의", order: 1 },
  lessonIds: ["l1", "l2"],
  totalLessons: 2,
  onReviewConcept: vi.fn(),
};

const classic: QuizPanelQuestion[] = [
  { id: "q1", question: "첫 문제예요", options: [{ id: "a", text: "가" }, { id: "b", text: "나" }] },
  { id: "q2", question: "둘째 문제예요", options: [{ id: "a", text: "다" }, { id: "b", text: "라" }] },
];

const v2: QuizPanelQuestion[] = [
  { id: "q1", type: "choice", question: "객관식 문제예요", options: [{ id: "a", text: "가" }, { id: "b", text: "나" }] },
  {
    id: "q2",
    type: "choice",
    reviewOf: "l0",
    question: "복습 문제예요",
    options: [{ id: "a", text: "다" }, { id: "b", text: "라" }],
  },
  { id: "q3", type: "open", question: "서술형 문제예요", choices: [{ id: "a", text: "보기 글" }] },
];

const choiceOk = (id: string) => ({ questionId: id, correct: true, correctOptionId: "a", explanation: `${id} 해설` });
const openResult = {
  type: "open" as const,
  questionId: "q3",
  shown: true,
  checks: ["목적이 들어갔다", "형식이 들어갔다"],
  modelAnswers: ["모범답안 하나", "모범답안 둘"],
};

function reply(data: QuizGradeData) {
  requestGrade.mockResolvedValueOnce({ ok: true, data });
}

beforeEach(() => {
  window.localStorage.clear();
  progressStore.reset();
  requestGrade.mockReset();
});
afterEach(cleanup);

describe("QuizPanel 규격 v1(classic) 회귀", () => {
  it("서술형 UI·거울 안내 없이 '채점하기'로 채점한다", async () => {
    reply({ results: [choiceOk("q1"), choiceOk("q2")], allCorrect: true });
    render(<QuizPanel lessonId="l1" questions={classic} grading={grading} />);
    expect(screen.queryByText(/나에게 보여 주는 거울/)).toBeNull();
    expect(screen.queryByText("내 답 확인하기")).toBeNull();
    expect(screen.getByText("2문항을 모두 맞히면 1강이 완료돼요. 틀려도 다시 풀 수 있어요.")).toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "채점하기" });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getAllByRole("radio", { name: "가" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "다" })[0]);
    fireEvent.click(submit);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("2문항 중 2문항 맞았어요"));
    expect(requestGrade).toHaveBeenCalledWith("l1", { q1: "a", q2: "a" });
    expect(progressStore.getSnapshot().lessons.l1?.completedAt).toBeTruthy();
  });
});

describe("QuizPanel 채점 버튼이 꺼진 이유", () => {
  it("꺼져 있는 동안 남은 문제 수와 할 일을 알려 주고 aria-describedby로 잇는다", () => {
    render(<QuizPanel lessonId="l1" questions={classic} grading={grading} />);
    const submit = screen.getByRole("button", { name: "채점하기" });
    expect(submit).toBeDisabled();
    const hint = screen.getByText("아직 답하지 않은 문제가 2개 있어요. 보기를 모두 골라야 채점할 수 있어요.");
    expect(submit).toHaveAttribute("aria-describedby", hint.id);
    fireEvent.click(screen.getAllByRole("radio", { name: "가" })[0]);
    expect(screen.getByText(/답하지 않은 문제가 1개/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("radio", { name: "다" })[0]);
    expect(submit).toBeEnabled();
    expect(submit).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText(/답하지 않은 문제/)).toBeNull();
  });

  it("서술형이 있으면 '내 답 확인하기'를 안내한다", () => {
    render(<QuizPanel lessonId="l1" questions={v2} grading={grading} />);
    expect(screen.getByText(/답하지 않은 문제가 3개 있어요.*'내 답 확인하기'를 눌러 주세요/)).toBeInTheDocument();
  });
});

describe("QuizPanel 규격 v2: 서술·수정형", () => {
  it("거울 안내와 복습 꼬리표를 보여 주고, 서술형을 확인해야 채점 버튼이 열린다", () => {
    render(<QuizPanel lessonId="l1" questions={v2} grading={grading} />);
    expect(screen.getByText("틀려도 점수에 영향 없어요. 나에게 보여 주는 거울이에요.")).toBeInTheDocument();
    expect(screen.getByText("복습")).toBeInTheDocument();
    expect(screen.getByText(/말로 해도 돼요/)).toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "채점하고 모범답안 보기" });
    fireEvent.click(screen.getAllByRole("radio", { name: "가" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "다" })[0]);
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "내 답 확인하기" }));
    expect(submit).toBeEnabled();
  });

  it("말로만 답해도(글 없이) 확인할 수 있고, 글 내용은 서버로 보내지 않는다", async () => {
    reply({ results: [choiceOk("q1"), choiceOk("q2"), openResult], allCorrect: true });
    render(<QuizPanel lessonId="l1" questions={v2} grading={grading} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "아주 비밀스러운 내 답" } });
    fireEvent.click(screen.getAllByRole("radio", { name: "가" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "다" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "내 답 확인하기" }));
    fireEvent.click(screen.getByRole("button", { name: "채점하고 모범답안 보기" }));
    await waitFor(() => expect(screen.getByText("모범답안 하나")).toBeInTheDocument());
    expect(requestGrade).toHaveBeenCalledWith("l1", { q1: "a", q2: "a", q3: "shown" });
    expect(JSON.stringify(requestGrade.mock.calls)).not.toContain("비밀스러운");
    expect(screen.getByText("아주 비밀스러운 내 답")).toBeInTheDocument();
  });

  it("보기를 골라도 확인할 수 있고, 글을 고치면 확인이 풀린다", () => {
    render(<QuizPanel lessonId="l1" questions={v2} grading={grading} />);
    fireEvent.click(screen.getByRole("radio", { name: "보기 글" }));
    fireEvent.click(screen.getByRole("button", { name: "내 답 확인하기" }));
    expect(screen.getByRole("button", { name: "다시 고치기" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "추가" } });
    expect(screen.getByRole("button", { name: "내 답 확인하기" })).toBeInTheDocument();
  });

  it("통과 규칙: 객관식 전부 정답 + 서술형 한 번 확인이면 완료되고, 체크 개수는 통과와 무관하다", async () => {
    reply({ results: [choiceOk("q1"), choiceOk("q2"), openResult], allCorrect: true });
    render(<QuizPanel lessonId="l1" questions={v2} grading={grading} />);
    fireEvent.click(screen.getAllByRole("radio", { name: "가" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "다" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "내 답 확인하기" }));
    fireEvent.click(screen.getByRole("button", { name: "채점하고 모범답안 보기" }));
    await waitFor(() => expect(screen.getByText("모범답안 둘")).toBeInTheDocument());
    // 자가 체크를 하나도 하지 않았어도 이미 완료
    const lesson = progressStore.getSnapshot().lessons.l1;
    expect(lesson?.completedAt).toBeTruthy();
    expect(lesson?.quizPassedAt).toBeTruthy();
    expect(lesson?.selfChecks).toBeUndefined();
    expect(lesson?.lastQuiz?.answers).toEqual({ q1: "a", q2: "a", q3: "shown" });
    expect(lesson?.lastQuiz?.correctIds).toEqual(["q1", "q2", "q3"]);
    expect(screen.getAllByRole("status").some((el) => el.textContent === "객관식 2문항 중 2문항 맞았어요 · 생각해 보기 1개 확인했어요")).toBe(true);
  });

  it("자가 체크 개수를 저장한다(점수에는 영향 없음)", async () => {
    reply({ results: [choiceOk("q1"), choiceOk("q2"), openResult], allCorrect: true });
    render(<QuizPanel lessonId="l1" questions={v2} grading={grading} />);
    fireEvent.click(screen.getAllByRole("radio", { name: "가" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "다" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "내 답 확인하기" }));
    fireEvent.click(screen.getByRole("button", { name: "채점하고 모범답안 보기" }));
    await waitFor(() => expect(screen.getByLabelText("목적이 들어갔다")).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText("목적이 들어갔다"));
    expect(progressStore.getSnapshot().lessons.l1?.selfChecks).toEqual({ q3: 1 });
    fireEvent.click(screen.getByLabelText("형식이 들어갔다"));
    expect(progressStore.getSnapshot().lessons.l1?.selfChecks).toEqual({ q3: 2 });
    fireEvent.click(screen.getByLabelText("목적이 들어갔다"));
    expect(progressStore.getSnapshot().lessons.l1?.selfChecks).toEqual({ q3: 1 });
  });

  it("객관식이 틀리면 완료되지 않고, 틀린 문제만 다시 풀 수 있다(서술형 확인은 유지)", async () => {
    reply({
      results: [choiceOk("q1"), { ...choiceOk("q2"), correct: false }, openResult],
      allCorrect: false,
    });
    render(<QuizPanel lessonId="l1" questions={v2} grading={grading} />);
    fireEvent.click(screen.getAllByRole("radio", { name: "가" })[0]);
    fireEvent.click(screen.getAllByRole("radio", { name: "라" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "내 답 확인하기" }));
    fireEvent.click(screen.getByRole("button", { name: "채점하고 모범답안 보기" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "틀린 문제 다시 풀기" })).toBeInTheDocument());
    expect(progressStore.getSnapshot().lessons.l1?.completedAt).toBeUndefined();
    expect(progressStore.getSnapshot().lessons.l1?.quizPassedAt).toBeUndefined();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "틀린 문제 다시 풀기" }));
    });
    // 서술형은 이미 확인한 상태라 틀린 객관식만 고르면 채점할 수 있다
    expect(screen.getByRole("button", { name: "다시 고치기" })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("radio", { name: "다" })[0]);
    expect(screen.getByRole("button", { name: "채점하고 모범답안 보기" })).toBeEnabled();
  });
});
