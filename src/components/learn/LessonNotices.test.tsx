import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { progressStore } from "@/lib/progress/store";
import { LessonNotices } from "./LessonNotices";
import { PrerequisiteNote } from "./PrerequisiteNote";
import { SafetyGateBanner } from "./SafetyGateBanner";

const cards = [{ id: "beginner-12", slug: "safe-1", title: "넣으면 안 되는 것", order: 3 }];
const core = [1, 2, 3].map((order) => ({ id: `l${order}`, slug: `s${order}`, title: `강의${order}`, order }));

beforeEach(() => act(() => progressStore.reset()));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderNotices(currentId = "l3", gate = cards) {
  return render(
    <LessonNotices>
      <SafetyGateBanner courseSlug="beginner" cards={gate} />
      <PrerequisiteNote courseSlug="beginner" coreLessons={core} currentId={currentId} />
    </LessonNotices>,
  );
}

describe("LessonNotices", () => {
  it("래퍼는 fixed이고 흐름용 마진·static 위치가 없으며 클릭은 자식만 받는다", () => {
    const { container } = renderNotices();
    const wrapper = container.querySelector("[data-lesson-notices]") as HTMLElement;
    const cls = wrapper.className.split(/\s+/);
    expect(cls).toContain("fixed");
    expect(cls).toContain("pointer-events-none");
    expect(cls).toContain("z-40");
    expect(cls.some((c) => /^-?m[trblxy]?-/.test(c))).toBe(false);
    expect(cls).not.toContain("static");
    expect(cls).not.toContain("relative");
    expect((wrapper.firstElementChild as HTMLElement).className).toContain("pointer-events-auto");
  });

  it("래퍼 자체에는 배경·패딩(세로)·테두리·그림자가 없다", () => {
    const { container } = renderNotices();
    const cls = (container.querySelector("[data-lesson-notices]") as HTMLElement).className;
    expect(cls).not.toMatch(/(^|\s)(bg-|border|shadow|py-|pt-|pb-|p-)/);
  });

  it("두 배너가 모두 null이면 래퍼에 카드·글자가 없다", () => {
    const { container } = renderNotices("l1", []);
    const wrapper = container.querySelector("[data-lesson-notices]") as HTMLElement;
    expect(wrapper.textContent).toBe("");
    expect(wrapper.querySelectorAll("aside")).toHaveLength(0);
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("배너 둘 다 role=note·aria-label·data 속성을 유지하고, 흐름 안 클래스(mb-·static)가 없다", () => {
    renderNotices();
    const gate = screen.getByRole("note", { name: "안전 카드 안내" });
    const prereq = screen.getByRole("note", { name: "앞 강 안내" });
    expect(gate).toHaveAttribute("data-safety-gate");
    expect(prereq).toHaveAttribute("data-prerequisite-note");
    for (const el of [gate, prereq]) {
      const cls = el.className.split(/\s+/);
      expect(cls.some((c) => /^mb-/.test(c))).toBe(false);
      expect(cls).not.toContain("static");
      expect(el.closest("[data-lesson-notices]")).not.toBeNull();
    }
    expect(screen.getByRole("link", { name: "안전 카드 보러 가기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "안전 카드 안내 닫기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "앞 강 안내 닫기" })).toBeInTheDocument();
  });

  it("막대 높이 변수와 안전 영역을 바닥 오프셋에 쓰고 md 이상은 bottom-6이다", () => {
    const { container } = renderNotices();
    const cls = (container.querySelector("[data-lesson-notices]") as HTMLElement).className;
    expect(cls).toContain("--mobile-bar-h");
    expect(cls).toContain("safe-area-inset-bottom");
    expect(cls).toContain("md:bottom-6");
  });

  it("띠 쌓임 높이를 --lesson-notices-h로 알리고, 사라지면 거둔다", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ height: 310.2 } as DOMRect);
    const { unmount } = renderNotices();
    expect(document.documentElement.style.getPropertyValue("--lesson-notices-h")).toBe("311px");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--lesson-notices-h")).toBe("");
  });

  it("둘 다 닫으면 컨테이너에 자식이 없다(빈 공간 없음)", () => {
    const { container } = renderNotices();
    fireEvent.click(screen.getByRole("button", { name: "앞 강 안내 닫기" }));
    expect(screen.queryByRole("note", { name: "앞 강 안내" })).toBeNull();
    expect(screen.getByRole("note", { name: "안전 카드 안내" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "안전 카드 안내 닫기" }));
    const stack = container.querySelector("[data-lesson-notices] > div") as HTMLElement;
    expect(stack.childElementCount).toBe(0);
  });
});
