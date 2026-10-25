import type { CourseMeta, Level } from "@/lib/content/schema";
import type { Level as TagLevel } from "@/components/ui/Tag";

const TAG_LEVEL: Record<Level, TagLevel> = {
  초급: "beginner",
  중급: "intermediate",
  고급: "advanced",
};

export function toTagLevel(level: Level): TagLevel {
  return TAG_LEVEL[level];
}

type Outline = Pick<CourseMeta, "outline">;

export function lessonCount(course: Outline): number {
  return course.outline.length;
}

export function quizTotal(course: Outline): number {
  return course.outline.reduce((sum, item) => sum + item.quizCount, 0);
}

export function averageMinutes(course: Outline): number {
  const total = course.outline.reduce((sum, item) => sum + item.minutes, 0);
  return Math.round(total / Math.max(course.outline.length, 1));
}

/** "10강 · 강의당 10분 안팎 · 퀴즈 26문항". 준비 중이면 "8강 · 준비 중". */
export function courseMetaText(course: Pick<CourseMeta, "outline" | "status">): string {
  const count = lessonCount(course);
  if (course.status === "coming-soon") return `${count}강 · 준비 중`;
  const per = Math.round(averageMinutes(course) / 5) * 5 || 5;
  return `${count}강 · 강의당 ${per}분 안팎 · 퀴즈 ${quizTotal(course)}문항`;
}
