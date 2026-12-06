import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { CourseHero } from "@/components/learn/CourseHero";
import { CourseOutcomes } from "@/components/learn/CourseOutcomes";
import type { LessonRef } from "@/components/learn/course-progress";
import { CourseRelated, type CourseRelatedLink } from "@/components/learn/CourseRelated";
import { CourseRoadmap } from "@/components/learn/CourseRoadmap";
import { NextCourseWaitlist } from "@/components/learn/NextCourseWaitlist";
import { lessonCount } from "@/components/learn/course-stats";
import { AdSlot } from "@/components/ui/AdSlot";
import { getCourse, getCourses, getLessons, type CourseMeta } from "@/lib/content";
import { isCourseIndexable } from "@/lib/seo/indexable";
import { courseJsonLd, JsonLd } from "@/lib/seo/jsonld";

interface PageProps {
  params: Promise<{ course: string }>;
}

export function generateStaticParams(): { course: string }[] {
  return getCourses().map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course) return {};
  const path = `/courses/${course.slug}`;
  return {
    title: course.title,
    description: course.description,
    alternates: { canonical: path },
    robots: isCourseIndexable(course) ? undefined : { index: false, follow: true },
    openGraph: { type: "website", title: course.title, description: course.description, url: path },
  };
}

function relatedLinks(next: CourseMeta | undefined): CourseRelatedLink[] {
  const nextLink = next
    ? [{ href: `/courses/${next.slug}`, label: `다음 코스: ${next.title}${next.status === "coming-soon" ? " (준비 중)" : ""}` }]
    : [];
  return [
    ...nextLink,
    { href: "/prompts", label: "프롬프트 템플릿 보기" },
    { href: "/guides", label: "AI 도구 가이드 보기" },
  ];
}

export default async function CoursePage({ params }: PageProps) {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();

  const lessons = getLessons(course.slug);
  const refs: LessonRef[] = lessons.map((l) => ({ id: l.id, slug: l.slug, title: l.title, order: l.order }));
  const next = course.next ? getCourse(course.next) : undefined;
  const open = course.status === "open";

  return (
    <>
      <JsonLd
        data={courseJsonLd({
          title: course.title,
          description: course.description,
          path: `/courses/${course.slug}`,
          level: course.level,
          lessonCount: lessonCount(course),
          outcomes: course.outcomes.map((o) => o.title),
        })}
      />
      <CourseHero course={course} lessons={refs} />

      <Container className="grid gap-10 pb-16 pt-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-[72px]">
        <section aria-labelledby="roadmap-title">
          <h2 id="roadmap-title" className="text-h3 font-bold text-text-primary md:text-h2">
            강의 목록
          </h2>
          <p className="mt-2 text-body-sm text-text-secondary">
            {open
              ? `강의 ${lessonCount(course)}개를 순서대로 들어요. 강의 끝 퀴즈를 모두 맞히면 강의가 완료돼요.`
              : `강의 ${lessonCount(course)}개를 준비하고 있어요. 공개되면 여기서 순서대로 들을 수 있어요.`}
          </p>
          <CourseRoadmap course={course} lessons={refs} />
          <AdSlot size="leaderboard" className="mt-10" />
        </section>

        <div className="flex flex-col gap-5 lg:self-start">
          <CourseOutcomes outcomes={course.outcomes} />
          {next && next.status !== "open" ? <NextCourseWaitlist next={next} /> : null}
          <CourseRelated links={relatedLinks(next)} />
        </div>
      </Container>
    </>
  );
}
