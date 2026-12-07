import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prefsStore } from "@/lib/prefs";
import type { DiagnosticResultData, PublicDiagnosticQuestion } from "@/lib/content/diagnostic.types";
import { DiagnosticEntry } from "./DiagnosticEntry";
import { DiagnosticForm } from "./DiagnosticForm";

const QUESTIONS: PublicDiagnosticQuestion[] = [
  { id: "q1", type: "open", question: "이 질문을 더 잘 알아듣게 고쳐 써 보세요." },
  {
    id: "q2",
    type: "choice",
    question: "채팅에 넣으면 안 되는 것은 무엇인가요?",
    options: [
      { id: "a", text: "인증번호" },
      { id: "b", text: "레시피" },
      { id: "c", text: "메뉴 목록" },
    ],
  },
];

const RESULT: DiagnosticResultData = {
  recommended: { lessonId: "beginner-03", courseSlug: "beginner", lessonSlug: "be-specific", label: "6강", title: "구체적으로 묻기" },
  headline: "추천 시작 강: 초급 6강부터",
  message: "점수와 관계없이 3·4강은 꼭 보세요. 안전과 관련된 강이에요.",
  mustSee: [{ lessonId: "beginner-12", courseSlug: "beginner", lessonSlug: "safety-1", label: "3강", title: "안전 카드" }],
  items: [
    { type: "open", questionId: "q1", safety: false, correct: false, checks: [{ label: "누구에게", hit: false }], modelAnswers: ["예시"], explanation: "해설" },
    { type: "choice", questionId: "q2", safety: true, correct: false, correctOptionId: "a", explanation: "해설2" },
  ],
  correctCount: 0,
  total: 2,
  wrongSafety: true,
};

beforeEach(() => {
  window.localStorage.clear();
  prefsStore.reset();
  prefsStore.invalidate();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("DiagnosticForm", () => {
  it("모두 답하기 전에는 제출할 수 없다", () => {
    render(<DiagnosticForm questions={QUESTIONS} />);
    const submit = screen.getByRole("button", { name: "추천 시작 강 보기" });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getAllByRole("radio", { name: "인증번호" })[0]);
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "70대 어머니 선물을 표로 알려 줘" } });
    expect(submit).toBeEnabled();
  });

  it("'잘 모르겠어요'만 골라도 제출할 수 있고, 수행형 글은 비운 채 보낸다", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: RESULT }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<DiagnosticForm questions={QUESTIONS} />);
    const unsure = screen.getAllByRole("radio", { name: "잘 모르겠어요" });
    unsure.forEach((r) => fireEvent.click(r));
    fireEvent.click(screen.getByRole("button", { name: "추천 시작 강 보기" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ answers: { q1: "", q2: "dk" } });
  });

  it("결과를 보여 주고 prefs에 진단 결과를 저장한다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data: RESULT }) }));
    render(<DiagnosticForm questions={QUESTIONS} />);
    screen.getAllByRole("radio", { name: "잘 모르겠어요" }).forEach((r) => fireEvent.click(r));
    fireEvent.click(screen.getByRole("button", { name: "추천 시작 강 보기" }));
    expect(await screen.findByText("추천 시작 강: 초급 6강부터")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /3강 안전 카드/ })).toHaveAttribute("href", "/courses/beginner/safety-1");
    expect(screen.getByRole("link", { name: /6강 바로 가기/ })).toHaveAttribute("href", "/courses/beginner/be-specific");
    const saved = prefsStore.getSnapshot().diagnostic;
    expect(saved?.startLessonId).toBe("beginner-03");
    expect(saved?.mustSee).toEqual(["beginner-12"]);
  });

  it("요청이 실패하면 오류를 보여 주고 답을 지키며 다시 시도할 수 있다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ success: false, error: "요청이 너무 많아요." }) }));
    render(<DiagnosticForm questions={QUESTIONS} />);
    screen.getAllByRole("radio", { name: "잘 모르겠어요" }).forEach((r) => fireEvent.click(r));
    fireEvent.click(screen.getByRole("button", { name: "추천 시작 강 보기" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("요청이 너무 많아요.");
    expect(screen.getByRole("button", { name: "추천 시작 강 보기" })).toBeEnabled();
  });
});

describe("DiagnosticEntry", () => {
  const lessons = [{ id: "beginner-03", order: 6 }];
  it("결과가 없으면 진단 링크를 보여 준다", () => {
    render(<DiagnosticEntry lessons={lessons} />);
    expect(screen.getByRole("link", { name: /내 수준 알아보기/ })).toHaveAttribute("href", "/courses/diagnostic");
  });
  it("결과가 있으면 '진단 결과: 6강부터'를 보여 준다", () => {
    prefsStore.setDiagnostic({ at: "2026-12-07T00:00:00.000Z", startLessonId: "beginner-03", mustSee: [] });
    render(<DiagnosticEntry lessons={lessons} />);
    expect(screen.getByText(/진단 결과: 6강부터/)).toBeInTheDocument();
  });
});
