import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContinueBand } from "@/components/learn/ContinueBand";
import { CourseCard } from "@/components/learn/CourseCard";
import { GuideToolCards } from "@/components/guide/GuideToolCards";
import { LearnCards } from "@/components/home/LearnCards";
import { ResumeBanner } from "@/components/me/ResumeBanner";
import type { CourseMeta } from "@/lib/content/schema";
import { progressStore } from "@/lib/progress/store";

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

const imgs = (c: HTMLElement) => Array.from(c.querySelectorAll("img"));

const course: CourseMeta = {
  id: "beginner",
  slug: "beginner",
  level: "초급",
  title: "초급 코스",
  status: "open",
  visibility: "public",
  summary: "s",
  description: "d",
  outcomes: [{ title: "a", detail: "b" }],
  outline: [{ order: 1, title: "하나", goal: "g", minutes: 6, quizCount: 2 }],
  next: null,
};

describe("above-the-fold images (LCP)", () => {
  it("ContinueBand banner art is eager with high priority", () => {
    const { container } = render(
      <ContinueBand
        input={{ courseId: "b", courseSlug: "b", courseTitle: "t", total: 1, orders: [1], lessons: [] }}
        levelLabel="초급"
        courseTotal={3}
        startHref="/courses/b/x"
      />,
    );
    const [img] = imgs(container);
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("ResumeBanner art is eager with high priority", () => {
    const { container } = render(<ResumeBanner courses={[]} state={progressStore.getSnapshot()} />);
    const [img] = imgs(container);
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("CourseCard is lazy by default, eager with `eager`, high with `lcp`", () => {
    const lazy = render(<CourseCard course={course} />);
    expect(imgs(lazy.container)[0]).toHaveAttribute("loading", "lazy");
    lazy.unmount();
    const eager = render(<CourseCard course={course} eager />);
    expect(imgs(eager.container)[0]).toHaveAttribute("loading", "eager");
    expect(imgs(eager.container)[0]).not.toHaveAttribute("fetchpriority", "high");
    eager.unmount();
    const lcp = render(<CourseCard course={course} lcp />);
    expect(imgs(lcp.container)[0]).toHaveAttribute("loading", "eager");
    expect(imgs(lcp.container)[0]).toHaveAttribute("fetchpriority", "high");
  });

  it("GuideToolCards loads every card eagerly but prioritises only the first", () => {
    const { container } = render(
      <GuideToolCards
        groups={[
          { id: "basics", count: 1 },
          { id: "chatgpt", count: 1 },
        ]}
      />,
    );
    const list = imgs(container);
    expect(list.map((i) => i.getAttribute("loading"))).toEqual(["eager", "eager"]);
    expect(list.map((i) => i.getAttribute("fetchpriority"))).toEqual(["high", null]);
  });

  it("LearnCards loads its art eagerly but prioritises only the course card", () => {
    const { container } = render(
      <LearnCards
        course={{ lessons: 10, quizzes: 25, minutes: 100 }}
        promptCount={15}
        courseHref="/courses/beginner"
        quizHref="/quiz"
      />,
    );
    const list = imgs(container);
    expect(list).toHaveLength(3);
    expect(list.map((i) => i.getAttribute("loading"))).toEqual(["eager", "eager", "eager"]);
    expect(list.map((i) => i.getAttribute("fetchpriority"))).toEqual(["high", null, null]);
  });
});
