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

/** 강의당 시간을 5분 단위로 반올림한 "강의당 10분 안팎". */
export function perLessonText(course: Outline): string {
  const per = Math.round(averageMinutes(course) / 5) * 5 || 5;
  return `강의당 ${per}분 안팎`;
}

/** 카드·히어로의 짧은 메타 조각. 예: ["강의 10개", "강의당 10분 안팎"]. 준비 중이면 강의 수만. */
export function courseMetaParts(course: Pick<CourseMeta, "outline" | "status">): string[] {
  const count = `강의 ${lessonCount(course)}개`;
  return course.status === "coming-soon" ? [count] : [count, perLessonText(course)];
}

/** "10강 · 강의당 10분 안팎 · 퀴즈 26문항". 준비 중이면 "8강 · 준비 중". */
export function courseMetaText(course: Pick<CourseMeta, "outline" | "status">): string {
  const count = lessonCount(course);
  if (course.status === "coming-soon") return `${count}강 · 준비 중`;
  return `${count}강 · ${perLessonText(course)} · 퀴즈 ${quizTotal(course)}문항`;
}
