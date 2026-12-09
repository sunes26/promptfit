import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCourse,
  getLesson,
  getLessons,
  getVisibleCourses,
  type CourseMeta,
  type PublicLesson,
} from "@/lib/content";
import { coreOutline } from "@/components/learn/course-input";
import { lessonLabel } from "@/components/learn/lesson-label";
import type { BreadcrumbEntry } from "@/lib/seo/jsonld";
import { lessonKeywords as buildLessonKeywords } from "@/lib/seo/lesson-keywords";
import { isCourseIndexable } from "@/lib/seo/indexable";
import { pageOpenGraph } from "@/lib/seo/open-graph";

export interface LessonParams {
  course: string;
  lesson: string;
}

export interface ResolvedLesson {
  course: CourseMeta;
  lesson: PublicLesson;
  lessons: PublicLesson[];
  total: number;
  path: string;
  next?: { href: string; title: string; label: string };
}

/** 같은 트랙(코어는 코어끼리, 선택은 선택끼리)에서 order가 바로 다음인 공개 강의. 트랙 끝이면 없다. */
export function nextInTrack(
  lessons: readonly PublicLesson[],
  lesson: PublicLesson,
): PublicLesson | undefined {
  return lessons
    .filter((l) => l.track === lesson.track && l.order > lesson.order)
    .sort((a, b) => a.order - b.order)[0];
}

export function allLessonParams(): LessonParams[] {
  return getVisibleCourses().flatMap((c) =>
    getLessons(c.slug).map((l) => ({ course: c.slug, lesson: l.slug })),
  );
}

export function resolveLesson(courseSlug: string, lessonSlug: string): ResolvedLesson {
  const course = getCourse(courseSlug);
  const lesson = course ? getLesson(course.slug, lessonSlug) : undefined;
  if (!course || !lesson) notFound();
  const lessons = getLessons(course.slug);
  const following = nextInTrack(lessons, lesson);
  return {
    course,
    lesson,
    lessons,
    total: coreOutline(course).length,
    path: `/courses/${course.slug}/${lesson.slug}`,
    next: following
      ? {
          href: `/courses/${course.slug}/${following.slug}`,
          title: following.title,
          label: lessonLabel(following),
        }
      : undefined,
  };
}

/** 강의 Article JSON-LD의 keywords(코스 이름 + 쓰는 도구) */
export function lessonKeywords(r: ResolvedLesson): string[] {
  return buildLessonKeywords({ courseTitle: r.course.title, tools: r.lesson.tools });
}

export function lessonCrumbs(r: ResolvedLesson, extra?: BreadcrumbEntry): BreadcrumbEntry[] {
  return [
    { name: "홈", path: "/" },
    { name: "학습 코스", path: "/courses" },
    { name: r.course.title, path: `/courses/${r.course.slug}` },
    { name: lessonLabel(r.lesson), path: r.path },
    ...(extra ? [extra] : []),
  ];
}

export function lessonMetadata(r: ResolvedLesson, titleSuffix = ""): Metadata {
  const { lesson } = r;
  return {
    title: `${lesson.title}${titleSuffix}`,
    description: lesson.description,
    alternates: { canonical: r.path },
    // 코스 페이지·사이트맵과 같은 기준: 열린 코스의 강의만 색인한다.
    robots: isCourseIndexable(r.course) ? undefined : { index: false, follow: true },
    ...pageOpenGraph({
      path: r.path,
      title: lesson.title,
      description: lesson.description,
      type: "article",
      modifiedTime: lesson.lastVerified,
    }),
  };
}
