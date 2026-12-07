import { describe, expect, it } from "vitest";
import { formatStudyTime } from "@/components/learn/course-stats";
import type { CourseMeta } from "@/lib/content/schema";
import { absoluteUrl } from "@/lib/seo/jsonld";
import { courseLlmsLines, courseSummary } from "@/lib/seo/llms-courses";

const item = (order: number, minutes: number, extra: Partial<CourseMeta["outline"][number]> = {}) => ({
  order,
  title: `강${order}`,
  goal: "목표",
  minutes,
  quizCount: 3,
  ...extra,
});

const course: CourseMeta = {
  id: "demo",
  slug: "demo",
  level: "초급",
  title: "시험 코스",
  status: "open",
  visibility: "public",
  summary: "시험용 코스 소개 문장이에요.",
  description: "시험용 코스 설명 문장이에요.",
  outcomes: [{ title: "a", detail: "b" }],
  outline: [
    item(1, 5, { isCard: true, code: "0" }),
    item(2, 20),
    item(3, 25),
    item(101, 18, { track: "optional", code: "M1" }),
  ],
  next: null,
};

const lesson = (over: Partial<Parameters<typeof courseLlmsLines>[1][number]>) => ({
  course: "demo",
  slug: "s",
  title: "제목",
  description: "강의 설명이 여러\n줄이어도 한 줄이어야 해요.",
  order: 1,
  code: undefined,
  track: "core" as const,
  minutes: 10,
  isCard: false,
  safetyCard: false,
  ...over,
});

describe("formatStudyTime", () => {
  it("분 단위와 0.5시간 단위로 쓴다", () => {
    expect(formatStudyTime(45)).toBe("약 45분");
    expect(formatStudyTime(60)).toBe("약 1시간");
    expect(formatStudyTime(251)).toBe("약 4시간");
    expect(formatStudyTime(280)).toBe("약 4.5시간");
    expect(formatStudyTime(0)).toBe("약 1분");
  });
});

describe("courseSummary", () => {
  it("핵심 강 수·핵심 시간 합계·선택 개수를 쓴다(선택 시간은 합계에 안 넣는다)", () => {
    expect(courseSummary(course)).toBe("핵심 3강 · 약 50분 · 선택 1개");
  });

  it("선택 모듈이 없으면 그 조각을 뺀다", () => {
    expect(courseSummary({ outline: course.outline.filter((o) => o.track !== "optional") })).toBe("핵심 3강 · 약 50분");
  });
});

describe("courseLlmsLines", () => {
  const lines = courseLlmsLines(
    [course],
    [
      lesson({ slug: "ready", title: "준비 카드", code: "0", order: 1, minutes: 5, isCard: true }),
      lesson({ slug: "safe", title: "안전 카드", order: 2, minutes: 6, isCard: true, safetyCard: true }),
      lesson({ slug: "main", title: "본강", order: 3, minutes: 20 }),
      lesson({ slug: "extra", title: "더 해 보기", order: 101, code: "M1", track: "optional", minutes: 18 }),
      lesson({ course: "other", slug: "stray", title: "다른 코스" }),
    ],
  );
  const text = lines.join("\n");

  it("코스 줄에 핵심 N강 · 시간 · 선택 M개를 붙인다", () => {
    expect(lines[0]).toBe(
      `- [시험 코스](${absoluteUrl("/courses/demo")}): 시험용 코스 소개 문장이에요. (핵심 3강 · 약 50분 · 선택 1개)`,
    );
  });

  it("강 줄은 번호 표시를 쓰고 카드·안전 카드와 분량을 밝힌다", () => {
    expect(text).toContain("[시험 코스 0번 카드 준비 카드]");
    expect(text).toContain("(약 5분 · 카드)");
    expect(text).toContain("[시험 코스 2강 안전 카드]");
    expect(text).toContain("(약 6분 · 안전 카드)");
    expect(text).toContain("[시험 코스 3강 본강]");
    expect(text).toContain("(약 20분)");
  });

  it("선택 모듈은 소제목 아래로 따로 묶고 핵심 강 뒤에 둔다", () => {
    const heading = lines.indexOf("### 시험 코스 선택 모듈 (수료에 들어가지 않아요)");
    expect(heading).toBeGreaterThan(0);
    expect(lines[heading + 1]).toContain("[시험 코스 선택 M1 더 해 보기]");
    expect(lines.findIndex((l) => l.includes("본강"))).toBeLessThan(heading);
    expect(lines.slice(0, heading).some((l) => l.includes("선택 M1"))).toBe(false);
  });

  it("다른 코스의 강의는 섞이지 않는다", () => {
    expect(text).not.toContain("다른 코스");
  });

  it("선택 강의가 없으면 소제목이 없다", () => {
    const only = courseLlmsLines([{ ...course, outline: course.outline.slice(0, 3) }], [lesson({ title: "본강" })]);
    expect(only.some((l) => l.startsWith("###"))).toBe(false);
  });

  it("모든 링크 줄은 한 줄이다", () => {
    for (const l of lines.filter((x) => x.startsWith("- ["))) {
      expect(l).toMatch(/^- \[.+\]\(https?:\/\/[^)]+\): .+$/);
    }
  });
});
