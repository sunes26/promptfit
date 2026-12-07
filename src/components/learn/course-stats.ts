import type { CourseMeta, Level } from "@/lib/content/schema";
import type { Level as TagLevel } from "@/components/ui/Tag";

const TAG_LEVEL: Record<Level, TagLevel> = {
  초급: "beginner",
  중급: "intermediate",
  고급: "advanced",
  전문가: "expert",
};

export function toTagLevel(level: Level): TagLevel {
  return TAG_LEVEL[level];
}

type Outline = Pick<CourseMeta, "outline">;

/** 수료 기준이 되는 코어 강의만 센다. 선택 트랙은 optionalCount로 따로 센다. */
function coreItems(course: Outline): Outline["outline"] {
  return course.outline.filter((o) => o.track !== "optional");
}

export function lessonCount(course: Outline): number {
  return coreItems(course).length;
}

export function optionalCount(course: Outline): number {
  return course.outline.length - coreItems(course).length;
}

export function quizTotal(course: Outline): number {
  return coreItems(course).reduce((sum, item) => sum + item.quizCount, 0);
}

/** 수료 기준(코어) 강의의 표시 시간 합계(분). 선택 트랙은 넣지 않는다. */
export function coreMinutes(course: Outline): number {
  return coreItems(course).reduce((sum, item) => sum + item.minutes, 0);
}

/** 학습 시간 문구: 59분 이하는 "약 45분", 그 위는 0.5시간 단위로 "약 4시간"·"약 4.5시간". */
export function formatStudyTime(minutes: number): string {
  if (minutes < 60) return `약 ${Math.max(Math.round(minutes), 1)}분`;
  return `약 ${Math.round(minutes / 30) / 2}시간`;
}

export function averageMinutes(course: Outline): number {
  const items = coreItems(course);
  const total = items.reduce((sum, item) => sum + item.minutes, 0);
  return Math.round(total / Math.max(items.length, 1));
}

/** 강의당 시간을 5분 단위로 반올림한 "강의당 10분 안팎". */
export function perLessonText(course: Outline): string {
  const per = Math.round(averageMinutes(course) / 5) * 5 || 5;
  return `강의당 ${per}분 안팎`;
}

/** 카드·히어로의 짧은 메타 조각. 예: ["강의 10개", "강의당 10분 안팎"]. 준비 중이면 강의 수만. */
export function courseMetaParts(course: Pick<CourseMeta, "outline" | "status">): string[] {
  const optional = optionalCount(course);
  const count = `강의 ${lessonCount(course)}개${optional > 0 ? ` + 선택 ${optional}개` : ""}`;
  return course.status === "coming-soon" ? [count] : [count, perLessonText(course)];
}

/** "10강 · 강의당 10분 안팎 · 퀴즈 26문항". 준비 중이면 "8강 · 준비 중". */
export function courseMetaText(course: Pick<CourseMeta, "outline" | "status">): string {
  const count = lessonCount(course);
  if (course.status === "coming-soon") return `${count}강 · 준비 중`;
  return `${count}강 · ${perLessonText(course)} · 퀴즈 ${quizTotal(course)}문항`;
}
