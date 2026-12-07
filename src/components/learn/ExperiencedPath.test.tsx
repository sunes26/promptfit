import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import { ExperiencedPath, type ExperiencedPathProps } from "./ExperiencedPath";

const cards = [
  { id: "beginner-12", slug: "safe-1", title: "넣으면 안 되는 것 3가지", order: 3 },
  { id: "beginner-13", slug: "safe-2", title: "수상한 문자·전화", order: 4 },
];
const six = { id: "beginner-03", slug: "be-specific", title: "구체적으로 묻기", order: 6 };
const nine = { id: "beginner-07", slug: "refine", title: "대화로 다듬기", order: 9 };

const base: ExperiencedPathProps = {
  courseSlug: "beginner",
  courseTitle: "초급 코스",
  cards,
  missingCards: 0,
  start: { lesson: six, fallbackLabel: "6강" },
  shortcuts: [
    { lesson: nine, fallbackLabel: "9강" },
    { fallbackLabel: "13강" },
  ],
};

beforeEach(() => act(() => progressStore.reset()));
afterEach(cleanup);

describe("ExperiencedPath", () => {
  it("안전 카드 2장을 먼저 큰 카드로 보여 주고 링크한다", () => {
    render(<ExperiencedPath {...base} />);
    expect(screen.getByRole("heading", { name: /먼저 3분 카드 2장/ })).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "카드 보기" });
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/courses/beginner/safe-1",
      "/courses/beginner/safe-2",
    ]);
  });

  it("카드를 마치기 전에는 6강 시작 버튼이 꺼져 있고 남은 수를 알린다", () => {
    render(<ExperiencedPath {...base} />);
    expect(screen.getByRole("button", { name: "6강부터 시작" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "6강부터 시작" })).toBeNull();
    expect(screen.getByText("안전 카드 2장을 마치면 열려요.")).toBeInTheDocument();
  });

  it("두 카드를 모두 마치면 시작 버튼이 링크로 열리고 완료 표시가 붙는다", () => {
    render(<ExperiencedPath {...base} />);
    act(() => {
      progressStore.completeLesson("beginner", "beginner-12");
      progressStore.completeLesson("beginner", "beginner-13");
    });
    expect(screen.getByRole("link", { name: "6강부터 시작" })).toHaveAttribute("href", "/courses/beginner/be-specific");
    expect(screen.getAllByText("마쳤어요")).toHaveLength(2);
    expect(screen.queryByText(/마치면 열려요/)).toBeNull();
  });

  it("바로 가기는 찾은 강의만 링크하고 막지 않는다", () => {
    render(<ExperiencedPath {...base} />);
    expect(screen.getByRole("link", { name: "9강 · 대화로 다듬기" })).toHaveAttribute("href", "/courses/beginner/refine");
    expect(screen.queryByText(/13강/)).toBeNull();
  });

  it("안전 카드 원고가 아직 없으면 준비 중 안내를 보이고 시작 버튼을 막지 않는다", () => {
    render(<ExperiencedPath {...base} cards={[]} missingCards={2} />);
    expect(screen.getByText(/안전 카드를 준비하고 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "6강부터 시작" })).toBeInTheDocument();
  });

  it("한 장만 있으면 나머지는 준비 중 자리로 보인다", () => {
    render(<ExperiencedPath {...base} cards={[cards[0]]} missingCards={1} />);
    expect(screen.getByText("안전 카드 2장째는 준비 중이에요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "6강부터 시작" })).toBeDisabled();
  });

  it("시작 강의를 못 찾으면 코스 소개로 보낸다", () => {
    render(<ExperiencedPath {...base} cards={[]} missingCards={2} start={{ fallbackLabel: "6강" }} />);
    expect(screen.getByRole("link", { name: "초급 코스 보기" })).toHaveAttribute("href", "/courses/beginner");
  });
});
