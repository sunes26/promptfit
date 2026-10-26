import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, act, fireEvent, render, screen } from "@testing-library/react";
import { ToastProvider, useToast } from "./Toast";

function Trigger() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.show("복사됨")}>
      복사
    </button>
  );
}


describe("Toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("보였다가 2.5초 뒤 사라진다", () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    expect(screen.queryByText("복사됨")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "복사" }));
    expect(screen.getByRole("status")).toHaveTextContent("복사됨");

    act(() => {
      vi.advanceTimersByTime(2400);
    });
    expect(screen.getByText("복사됨")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByText("복사됨")).not.toBeInTheDocument();
  });

  it("다시 누르면 시간이 새로 시작된다", () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    const button = screen.getByRole("button", { name: "복사" });
    fireEvent.click(button);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    fireEvent.click(button);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("복사됨")).toBeInTheDocument();
  });
});
