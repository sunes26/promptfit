import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS } from "@/lib/progress/store";
import type { LessonProgress, ProgressState } from "@/lib/progress/types";
import { deriveAchievements } from "./achievements";
import type { MeCourse } from "./types";

const courses: MeCourse[] = [
  { id: "beginner", slug: "beginner", title: "초급 코스", open: true, total: 5, lessons: [] },
  { id: "advanced", slug: "advanced", title: "고급 코스", open: false, total: 4, lessons: [] },
];

const done = (id: string, completedAt: string, extra: Partial<LessonProgress> = {}): LessonProgress => ({
  lessonId: id,
  courseId: "beginner",
  tabsSeen: [],
  completedAt,
  ...extra,
});

const state = (patch: Partial<ProgressState>): ProgressState => ({
  ...EMPTY_PROGRESS,
  lessons: {},
  lastPosition: {},
  badges: {},
  ...patch,
});

const byId = (list: ReturnType<typeof deriveAchievements>) => Object.fromEntries(list.map((a) => [a.id, a]));

describe("deriveAchievements", () => {
  it("기록이 없으면 모두 잠겨 있고, 공개 전 코스의 수료 배지는 보이지 않는다", () => {
    const list = deriveAchievements(state({}), courses, "2026-12-10");
    expect(list.every((a) => !a.earned)).toBe(true);
    expect(list.map((a) => a.id)).toEqual([
      "first-lesson",
      "first-quiz",
      "lessons-5",
      "streak-3",
      "streak-7",
      "streak-30",
      "course-beginner",
    ]);
  });

  it("첫 강의·5개 완료 날짜를 한국 날짜로 낸다", () => {
    const lessons = Object.fromEntries(
      ["2026-12-01T15:10:00Z", "2026-12-03T01:00:00Z", "2026-12-04T01:00:00Z", "2026-12-05T01:00:00Z", "2026-12-06T16:00:00Z"].map(
        (at, i) => [`l${i}`, done(`l${i}`, at)],
      ),
    );
    const a = byId(deriveAchievements(state({ lessons }), courses, "2026-12-10"));
    expect(a["first-lesson"]).toMatchObject({ earned: true, earnedDay: "2026-12-02" });
    expect(a["lessons-5"]).toMatchObject({ earned: true, earnedDay: "2026-12-07" });
  });

  it("못 받은 배지는 진행 정도를 알려 준다", () => {
    const lessons = { l1: done("l1", "2026-12-09T01:00:00Z"), l2: done("l2", "2026-12-10T01:00:00Z") };
    const a = byId(deriveAchievements(state({ lessons }), courses, "2026-12-10"));
    expect(a["lessons-5"]).toMatchObject({ earned: false, progress: { value: 2, goal: 5 } });
    expect(a["streak-3"]).toMatchObject({ earned: false, progress: { value: 2, goal: 3 } });
  });

  it("연속 배지는 처음 채운 날로 받고, 지금 끊겨도 유지한다", () => {
    const activeDays = ["2026-11-01", "2026-11-02", "2026-11-03"];
    const a = byId(deriveAchievements(state({ activeDays }), courses, "2026-12-10"));
    expect(a["streak-3"]).toMatchObject({ earned: true, earnedDay: "2026-11-03" });
    expect(a["streak-7"]).toMatchObject({ earned: false, progress: { value: 0, goal: 7 } });
  });

  it("퀴즈 통과와 수료 배지를 반영하고, 받은 배지를 날짜순으로 앞에 둔다", () => {
    const s = state({
      lessons: { l1: done("l1", "2026-12-05T01:00:00Z", { quizPassedAt: "2026-12-04T01:00:00Z" }) },
      badges: { advanced: { earnedAt: "2026-12-08T01:00:00Z" } },
    });
    const list = deriveAchievements(s, courses, "2026-12-10");
    expect(list.filter((x) => x.earned).map((x) => x.id)).toEqual(["first-quiz", "first-lesson", "course-advanced"]);
    expect(byId(list)["course-beginner"]).toMatchObject({ earned: false });
  });

  it("미래 날짜(시계가 앞선 기기)로는 연속 배지를 주지 않는다", () => {
    const activeDays = ["2026-12-10", "2026-12-11", "2026-12-12"];
    const a = byId(deriveAchievements(state({ activeDays }), courses, "2026-12-10"));
    expect(a["streak-3"]).toMatchObject({ earned: false, progress: { value: 1, goal: 3 } });
  });
});
