import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import type { LessonRef } from "@/lib/progress/types";
import { missingPrerequisite } from "./prerequisite";
import { PrerequisiteNote } from "./PrerequisiteNote";

const core: LessonRef[] = [1, 2, 3].map((order) => ({
  id: `l${order}`,
  slug: `s${order}`,
  title: `강의${order}`,
  order,
}));

beforeEach(() => act(() => progressStore.reset()));
afterEach(cleanup);

describe("missingPrerequisite", () => {
  it("첫 강이면 null", () => {
    expect(missingPrerequisite(progressStore.getSnapshot(), core, "l1")).toBeNull();
  });

  it("앞 강을 안 끝냈으면 앞 강을 돌려준다", () => {
    expect(missingPrerequisite(progressStore.getSnapshot(), core, "l3")?.id).toBe("l2");
  });

  it("앞 강을 끝냈거나 이 강을 이미 끝냈으면 null", () => {
    act(() => progressStore.completeLesson("beginner", "l2"));
    expect(missingPrerequisite(progressStore.getSnapshot(), core, "l3")).toBeNull();
    act(() => progressStore.reset());
    act(() => progressStore.completeLesson("beginner", "l3"));
    expect(missingPrerequisite(progressStore.getSnapshot(), core, "l3")).toBeNull();
  });

  it("코어 목록에 없는 강(선택 트랙)은 null", () => {
    expect(missingPrerequisite(progressStore.getSnapshot(), core, "opt-1")).toBeNull();
  });
});

describe("PrerequisiteNote", () => {
  it("앞 강을 안 끝냈으면 안내와 이전 강 링크가 보인다(막지는 않는다)", () => {
    render(<PrerequisiteNote courseSlug="beginner" coreLessons={core} currentId="l3" />);
    expect(screen.getByRole("note", { name: "앞 강 안내" })).toHaveTextContent("앞 강을 먼저 하면 좋아요");
    expect(screen.getByRole("link", { name: "이전 강: 2강 강의2" })).toHaveAttribute("href", "/courses/beginner/s2");
  });

  it("앞 강을 마치면 사라진다", () => {
    render(<PrerequisiteNote courseSlug="beginner" coreLessons={core} currentId="l3" />);
    act(() => progressStore.completeLesson("beginner", "l2"));
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("첫 강에는 아무것도 그리지 않는다", () => {
    const { container } = render(<PrerequisiteNote courseSlug="beginner" coreLessons={core} currentId="l1" />);
    expect(container).toBeEmptyDOMElement();
  });
});
