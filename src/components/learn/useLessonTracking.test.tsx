import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLessonTracking } from "./useLessonTracking";

const lesson = { id: "beginner-02", slug: "first-chat", title: "첫 대화", order: 2 };

describe("useLessonTracking: lesson_start", () => {
  const gtag = vi.fn();

  beforeEach(() => {
    gtag.mockClear();
    window.gtag = gtag;
    window.localStorage.clear();
  });

  afterEach(() => {
    delete window.gtag;
  });

  it("주소의 탭을 읽기 전(active=null)에는 보내지 않는다", () => {
    renderHook(() => useLessonTracking("beginner", lesson, null));
    expect(gtag).not.toHaveBeenCalled();
  });

  it("탭이 정해지면 한 번 보내고, 탭을 옮기거나 다시 그려도 더 보내지 않는다", () => {
    const { rerender } = renderHook(({ tab }) => useLessonTracking("beginner", lesson, tab), {
      initialProps: { tab: null as "today" | "practice" | null },
    });
    rerender({ tab: "today" });
    rerender({ tab: "practice" });
    rerender({ tab: "practice" });
    const starts = gtag.mock.calls.filter((c) => c[1] === "lesson_start");
    expect(starts).toEqual([["event", "lesson_start", { lesson_id: "beginner-02", course_id: "beginner" }]]);
  });
});
