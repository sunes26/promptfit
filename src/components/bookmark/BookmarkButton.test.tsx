import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ToastProvider } from "@/components/ui/Toast";
import { progressStore } from "@/lib/progress";
import { BookmarkButton } from "./BookmarkButton";

function setup() {
  return render(
    <ToastProvider>
      <BookmarkButton type="guide" id="g-1" href="/guides/claude/start" title="클로드 시작하기" />
    </ToastProvider>,
  );
}

describe("BookmarkButton", () => {
  beforeEach(() => {
    act(() => progressStore.reset());
  });
  afterEach(cleanup);

  it("처음에는 눌리지 않은 상태다", () => {
    setup();
    expect(screen.getByRole("button", { pressed: false })).toHaveTextContent("저장");
  });

  it("누르면 aria-pressed와 저장소가 바뀌고 토스트를 보여준다", () => {
    setup();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button", { pressed: true })).toHaveTextContent("저장됨");
    expect(progressStore.isBookmarked("guide", "g-1")).toBe(true);
    expect(screen.getByText(/북마크에 저장했어요/)).toBeInTheDocument();
    expect(screen.getByText(/마이페이지에서 볼 수 있어요/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button", { pressed: false })).toBeInTheDocument();
    expect(progressStore.isBookmarked("guide", "g-1")).toBe(false);
    expect(screen.getByText("북마크에서 뺐어요")).toBeInTheDocument();
  });

  it("이미 저장된 항목은 눌린 상태로 시작한다", () => {
    act(() => {
      progressStore.toggleBookmark({ type: "guide", id: "g-1", href: "/guides/claude/start", title: "클로드 시작하기" });
    });
    setup();
    expect(screen.getByRole("button", { pressed: true })).toBeInTheDocument();
  });
});
