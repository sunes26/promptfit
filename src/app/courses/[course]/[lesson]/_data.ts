import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCourse,
  getCourses,
  getLesson,
  getLessons,
  type CourseMeta,
  type PublicLesson,
} from "@/lib/content";
import { absoluteUrl, type BreadcrumbEntry } from "@/lib/seo/jsonld";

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
  next?: { href: string; title: string };
}

export function allLessonParams(): LessonParams[] {
  return getCourses().flatMap((c) => getLessons(c.slug).map((l) => ({ course: c.slug, lesson: l.slug })));
}

export function resolveLesson(courseSlug: string, lessonSlug: string): ResolvedLesson {
  const course = getCourse(courseSlug);
  const lesson = course ? getLesson(course.slug, lessonSlug) : undefined;
  if (!course || !lesson) notFound();
  const lessons = getLessons(course.slug);
  const following = lessons.find((l) => l.order === lesson.order + 1);
  return {
    course,
    lesson,
    lessons,
    total: course.outline.length,
    path: `/courses/${course.slug}/${lesson.slug}`,
    next: following
      ? { href: `/courses/${course.slug}/${following.slug}`, title: following.title }
      : undefined,
  };
}

export function lessonCrumbs(r: ResolvedLesson, extra?: BreadcrumbEntry): BreadcrumbEntry[] {
  return [
    { name: "학습 코스", path: "/courses" },
    { name: r.course.title, path: `/courses/${r.course.slug}` },
    { name: `${r.lesson.order}강`, path: r.path },
    ...(extra ? [extra] : []),
  ];
}

export function lessonMetadata(r: ResolvedLesson, titleSuffix = ""): Metadata {
  const { lesson } = r;
  return {
    title: `${lesson.title}${titleSuffix}`,
    description: lesson.description,
    alternates: { canonical: r.path },
    openGraph: {
      type: "article",
      title: lesson.title,
      description: lesson.description,
      url: absoluteUrl(r.path),
      modifiedTime: lesson.lastVerified,
    },
  };
}
