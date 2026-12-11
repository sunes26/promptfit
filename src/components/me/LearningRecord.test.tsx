import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const vaultHolder = vi.hoisted(() => ({ ready: true, count: 0 }));
vi.mock("@/lib/vault/use-vault", () => ({
  useVault: () => ({
    ready: vaultHolder.ready,
    mode: "member",
    items: Array.from({ length: vaultHolder.count }, (_, i) => ({ id: `i${i}` })),
  }),
}));

import { progressStore } from "@/lib/progress/store";
import { kstDay } from "@/lib/progress/activity";
import { LearningRecord } from "./LearningRecord";
import { MeStats } from "./MeStats";
import type { MeCourse } from "./types";

const lessons = [
  { id: "l1", slug: "what-is-ai", title: "AI는 무엇인가", order: 1 },
  { id: "l2", slug: "first-chat", title: "첫 대화", order: 2 },
];
const courses: MeCourse[] = [
  { id: "beginner", slug: "beginner", title: "초급 코스", open: true, total: 5, lessons },
  { id: "advanced", slug: "advanced", title: "고급 코스", open: false, total: 4, lessons: [] },
];

beforeEach(() => {
  act(() => progressStore.reset());
  vaultHolder.ready = true;
  vaultHolder.count = 0;
});
afterEach(cleanup);

describe("MeStats", () => {
  it("기록이 없으면 0과 빈 정답률을 보여 준다", () => {
    render(<MeStats />);
    const stats = screen.getByRole("list", { name: "학습 요약" });
    expect(stats).toHaveTextContent("0완료한 강의");
    expect(stats).toHaveTextContent("–퀴즈 정답률");
    expect(stats).toHaveTextContent("0내 프롬프트");
  });

  it("완료 강의 수와 보관함 개수를 센다", () => {
    vaultHolder.count = 3;
    act(() => {
      progressStore.completeLesson("beginner", "l1");
    });
    render(<MeStats />);
    const stats = screen.getByRole("list", { name: "학습 요약" });
    expect(stats).toHaveTextContent("1완료한 강의");
    expect(stats).toHaveTextContent("3내 프롬프트");
    expect(stats).not.toHaveTextContent("북마크");
  });

  it("보관함이 준비되기 전에는 빈 값으로 자리를 잡는다", () => {
    vaultHolder.ready = false;
    render(<MeStats />);
    expect(screen.getByRole("list", { name: "학습 요약" })).toHaveTextContent("–내 프롬프트");
  });
});

describe("LearningRecord", () => {
  it("진도가 없으면 이어서 듣기 빈 배너와 시작 전 코스를 보여 준다", () => {
    render(<LearningRecord courses={courses} />);
    expect(screen.getByText("아직 듣던 강의가 없어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "코스 보러 가기" })).toHaveAttribute("href", "/courses");
    expect(screen.getByRole("progressbar", { name: "초급 코스 진도" })).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText("시작 전")).toBeInTheDocument();
    expect(screen.getByText("준비 중")).toBeInTheDocument();
  });

  it("북마크 섹션은 보관함으로 옮겨 가서 더 이상 없다", () => {
    act(() => {
      progressStore.toggleBookmark({ type: "prompt", id: "p1", href: "/prompts/p1", title: "사과 메일 쓰기" });
    });
    render(<LearningRecord courses={courses} />);
    expect(screen.queryByRole("heading", { name: /북마크/ })).toBeNull();
    expect(screen.queryByText("사과 메일 쓰기")).toBeNull();
  });

  it("멈춘 강의를 배너로 보여 주고 코스 카드는 그 자리로 이어진다", () => {
    act(() => {
      progressStore.completeLesson("beginner", "l1");
      progressStore.markTabSeen("beginner", lessons[1], "practice");
    });
    render(<LearningRecord courses={courses} />);
    const resume = screen.getByRole("link", { name: "2강 이어서 듣기" });
    expect(resume).toHaveAttribute("href", "/courses/beginner/first-chat?tab=practice");
    expect(screen.getByText("초급 코스 · 2강")).toBeInTheDocument();
    expect(screen.getByText("1 / 5강")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /초급 코스/ })).toHaveAttribute(
      "href",
      "/courses/beginner/first-chat?tab=practice",
    );
  });

  it("연속 학습 카드와 배지(받은 것·잠긴 것)를 보여 준다", () => {
    act(() => {
      progressStore.completeLesson("beginner", "l1");
    });
    const today = kstDay(new Date()) ?? "";
    render(<LearningRecord courses={courses} today={today} />);
    expect(screen.getByText("1일")).toBeInTheDocument();
    expect(screen.getByText("오늘도 배웠어요. 내일 오면 2일째예요.")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "최근 14일 학습 기록" }).children).toHaveLength(14);
    const badges = screen.getByRole("heading", { name: /받은 배지/ });
    expect(badges).toHaveTextContent("받은 배지 1 / 7");
    expect(screen.getByText("첫 강의 완료")).toBeInTheDocument();
    expect(screen.getByText(/강의 5개를 마치면 받아요 · 지금 1\/5/)).toBeInTheDocument();
  });
});
