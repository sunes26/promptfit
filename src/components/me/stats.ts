import type { CourseProgressInput } from "@/components/learn/course-progress";
import { lessonLabel } from "@/components/learn/lesson-label";
import { courseProgress, type LastPosition, type ProgressState } from "@/lib/progress";
import type { MeCourse } from "./types";

export interface MeStatsValue {
  /** 완료한 강의 수 */
  completed: number;
  /** 강의별 마지막 퀴즈 기준 정답률(0~100). 푼 퀴즈가 없으면 null */
  accuracy: number | null;
  bookmarks: number;
}

/** 브라우저에 저장된 기록에서 바로 셀 수 있는 숫자만 낸다. */
export function meStats(state: ProgressState): MeStatsValue {
  const lessons = Object.values(state.lessons);
  const completed = lessons.filter((l) => Boolean(l.completedAt)).length;
  const quizzes = lessons.flatMap((l) => (l.lastQuiz ? [l.lastQuiz] : []));
  const asked = quizzes.reduce((sum, q) => sum + Object.keys(q.answers).length, 0);
  const correct = quizzes.reduce(
    (sum, q) => sum + Math.min(q.correctIds.length, Object.keys(q.answers).length),
    0,
  );
  const accuracy = asked > 0 ? Math.round((correct / asked) * 100) : null;
  return { completed, accuracy, bookmarks: state.bookmarks.length };
}

export interface ResumeItem {
  course: MeCourse;
  pos: LastPosition;
}

/** 가장 최근에 멈춘 코스. 없으면 null. */
export function latestResume(state: ProgressState, courses: readonly MeCourse[]): ResumeItem | null {
  const items = courses.flatMap((course) => {
    const pos = state.lastPosition[course.id];
    return pos ? [{ course, pos }] : [];
  });
  if (items.length === 0) return null;
  return items.reduce((a, b) => (b.pos.at > a.pos.at ? b : a));
}

export function resumeHref(course: MeCourse, pos: LastPosition): string {
  const base = `/courses/${course.slug}/${pos.lessonSlug}`;
  return pos.tab === "concept" ? base : `${base}?tab=${pos.tab}`;
}

/** 멈춘 곳이 있으면 그 강의로, 없으면 코스 소개로. */
export function courseHref(state: ProgressState, course: MeCourse): string {
  const pos = state.lastPosition[course.id];
  return pos ? resumeHref(course, pos) : `/courses/${course.slug}`;
}

export interface CourseProgressValue {
  done: number;
  total: number;
  complete: boolean;
}

/** 코스 화면과 같은 기준: 전체 강의 수(공개 전 포함)를 모두 끝내야 수료. */
export function progressOf(state: ProgressState, course: MeCourse): CourseProgressValue {
  const core = course.lessons.filter((l) => l.track !== "optional");
  const p = courseProgress(state, course.id, core);
  const total = Math.max(course.total, p.total);
  return { done: p.done, total, complete: total > 0 && p.done >= total };
}

/** 멈춘 곳의 번호 표시. 강의 목록에서 찾으면 코드("0번 카드", "선택 M1")를 쓰고, 없으면 "N강". */
export function positionLabel(course: MeCourse, pos: LastPosition): string {
  const lesson = course.lessons.find((l) => l.id === pos.lessonId);
  return lessonLabel({ order: pos.order, code: lesson?.code, track: lesson?.track });
}

/** 개편 안내 띠가 읽는 진도 입력(코스 slug가 곧 진도 저장소의 courseId). */
export function meCourseInput(course: MeCourse): Pick<CourseProgressInput, "courseId" | "courseSlug" | "courseTitle" | "total" | "lessons"> {
  return {
    courseId: course.id,
    courseSlug: course.slug,
    courseTitle: course.title,
    total: course.total,
    lessons: course.lessons,
  };
}
