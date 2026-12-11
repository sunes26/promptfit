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

  it("링크가 있으면 밑줄 링크와 둘째 줄을 보이고 4초 뒤 사라진다", () => {
    function WithAction() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() =>
            toast.show("보관함에 저장했어요", {
              action: { label: "보러 가기", href: "/me/prompts/abc" },
              detail: "로그인하면 기기를 바꿔도 이어서 쓸 수 있어요",
            })
          }
        >
          저장
        </button>
      );
    }
    render(
      <ToastProvider>
        <WithAction />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    const link = screen.getByRole("link", { name: "보러 가기" });
    expect(link).toHaveAttribute("href", "/me/prompts/abc");
    expect(link.className).toContain("pointer-events-auto");
    expect(screen.getByText("로그인하면 기기를 바꿔도 이어서 쓸 수 있어요")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3900);
    });
    expect(screen.getByRole("link", { name: "보러 가기" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("link", { name: "보러 가기" })).not.toBeInTheDocument();
  });

  it("durationMs로 표시 시간을 바꾼다", () => {
    function Long() {
      const toast = useToast();
      return (
        <button type="button" onClick={() => toast.show("오래", { durationMs: 6000 })}>
          길게
        </button>
      );
    }
    render(
      <ToastProvider>
        <Long />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "길게" }));
    act(() => {
      vi.advanceTimersByTime(5900);
    });
    expect(screen.getByText("오래")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByText("오래")).not.toBeInTheDocument();
  });
  it("마우스를 올려 두는 동안은 사라지지 않고, 내리면 남은 시간만큼 뒤에 사라진다", () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "복사" }));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    const bubble = screen.getByText("복사됨");
    fireEvent.mouseEnter(bubble);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("복사됨")).toBeInTheDocument();
    fireEvent.mouseLeave(bubble);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByText("복사됨")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByText("복사됨")).not.toBeInTheDocument();
  });

  it("포커스가 안에 있는 동안은 사라지지 않고, 포커스가 나가면 다시 흐른다", () => {
    function WithLink() {
      const toast = useToast();
      return (
        <button type="button" onClick={() => toast.show("저장했어요", { action: { label: "보러 가기", href: "/me/prompts" } })}>
          저장
        </button>
      );
    }
    render(
      <ToastProvider>
        <WithLink />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    const link = screen.getByRole("link", { name: "보러 가기" });
    fireEvent.focus(link);
    act(() => {
      vi.advanceTimersByTime(20000);
    });
    expect(screen.getByRole("link", { name: "보러 가기" })).toBeInTheDocument();
    fireEvent.blur(link);
    act(() => {
      vi.advanceTimersByTime(4100);
    });
    expect(screen.queryByRole("link", { name: "보러 가기" })).not.toBeInTheDocument();
  });
});
