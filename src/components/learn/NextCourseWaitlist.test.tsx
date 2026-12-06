import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import { NextCourseWaitlist } from "./NextCourseWaitlist";

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

describe("NextCourseWaitlist", () => {
  it("준비 중인 다음 코스를 코스 슬러그로 알림 신청한다", () => {
    render(<NextCourseWaitlist next={{ slug: "intermediate", title: "중급 코스", summary: "기법을 익혀요" }} />);
    expect(screen.getByRole("heading", { name: "중급 코스" })).toBeInTheDocument();
    act(() => screen.getByRole("button", { name: "공개되면 알림 받기" }).click());
    expect(progressStore.getSnapshot().waitlist).toEqual(["intermediate"]);
    expect(screen.getByRole("button", { name: "알림 신청됨" })).toHaveAttribute("aria-pressed", "true");
  });
});
