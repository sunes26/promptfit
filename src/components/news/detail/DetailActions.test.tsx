import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DetailActions } from "./DetailActions";

const TITLE = "제목";
const BULLETS = ["하나", "둘", "셋"] as const;

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", { value, configurable: true });
}

function renderActions() {
  return render(<DetailActions title={TITLE} bullets={BULLETS} weeklyHref="/news/2026-12-1w" />);
}

describe("DetailActions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("links to the weekly page", () => {
    renderActions();
    expect(screen.getByRole("link", { name: "주간 전체소식 보기" })).toHaveAttribute("href", "/news/2026-12-1w");
  });

  it("toggles the saved state with aria-pressed", () => {
    renderActions();
    const button = screen.getByRole("button", { name: "저장하기" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);
    const saved = screen.getByRole("button", { name: "저장됨" });
    expect(saved).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(saved);
    expect(screen.getByRole("button", { name: "저장하기" })).toHaveAttribute("aria-pressed", "false");
  });

  it("copies title and bullets, shows 복사됨, then resets", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    renderActions();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "핵심 요약 복사" }));
    });
    expect(writeText).toHaveBeenCalledWith("제목\n- 하나\n- 둘\n- 셋");
    expect(screen.getByRole("button", { name: "복사됨" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(screen.getByRole("button", { name: "핵심 요약 복사" })).toBeInTheDocument();
  });

  it("shows a failure state when the clipboard rejects", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("denied")) });
    renderActions();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "핵심 요약 복사" }));
    });
    expect(screen.getByRole("button", { name: "복사하지 못했어요" })).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });

  it("shows a failure state when the clipboard API is unavailable", async () => {
    setClipboard(undefined);
    renderActions();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "핵심 요약 복사" }));
    });
    expect(screen.getByRole("button", { name: "복사하지 못했어요" })).toBeInTheDocument();
  });
});
