import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StreakCard, streakMessage } from "./StreakCard";

afterEach(cleanup);

describe("streakMessage", () => {
  it("상태마다 다른 안내를 낸다", () => {
    expect(streakMessage(3, true, true)).toBe("오늘도 배웠어요. 내일 오면 4일째예요.");
    expect(streakMessage(3, false, true)).toBe("오늘 한 강의만 들으면 4일로 이어져요.");
    expect(streakMessage(0, false, true)).toBe("오늘 한 강의를 들으면 연속 1일째가 다시 시작돼요.");
    expect(streakMessage(0, false, false)).toBe("강의를 하나 열면 연속 1일째가 시작돼요.");
  });
});

describe("StreakCard", () => {
  it("현재·최장 연속과 최근 14일을 보여 준다", () => {
    render(
      <StreakCard
        days={["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23", "2026-12-08", "2026-12-09"]}
        today="2026-12-10"
      />,
    );
    expect(screen.getByText("2일")).toBeInTheDocument();
    expect(screen.getByText("최장 4일")).toBeInTheDocument();
    expect(screen.getByText("오늘 한 강의만 들으면 3일로 이어져요.")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "최근 14일 학습 기록" });
    expect(list.children).toHaveLength(14);
    expect(list.firstElementChild).toHaveTextContent("11월 27일 쉼");
    expect(list.lastElementChild).toHaveTextContent("오늘 쉼");
    expect(screen.getByText("12월 9일 배움")).toBeInTheDocument();
  });
});
