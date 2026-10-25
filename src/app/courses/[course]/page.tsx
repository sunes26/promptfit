import { Award } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { CourseHero } from "@/components/learn/CourseHero";
import { CourseOutcomes } from "@/components/learn/CourseOutcomes";
import { CourseRoadmap } from "@/components/learn/CourseRoadmap";
import { lessonCount } from "@/components/learn/course-stats";
import { AdSlot } from "@/components/ui/AdSlot";
import { Button } from "@/components/ui/Button";
import { getCourse, getCourses, getLessons } from "@/lib/content";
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

export default async function CoursePage({ params }: PageProps) {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();

  const lessons = getLessons(course.slug);
  const lessonSlugs: Record<number, string> = Object.fromEntries(lessons.map((l) => [l.order, l.slug]));
  const firstSlug = lessons[0]?.slug;
  const firstHref = firstSlug ? `/courses/${course.slug}/${firstSlug}` : undefined;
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
      <CourseHero course={course} firstLessonHref={firstHref} />

      <Container className="grid gap-10 py-10 md:grid-cols-[1fr_360px] md:gap-12 md:py-14">
        <section aria-labelledby="roadmap-title">
          <h2 id="roadmap-title" className="text-h2 font-bold text-text-primary">
            로드맵
          </h2>
          <p className="mt-2 text-body-sm text-text-secondary">
            {open
              ? `강의 ${lessonCount(course)}개를 순서대로 들어요. 강의 끝 퀴즈를 모두 맞히면 강의가 완료돼요.`
              : `강의 ${lessonCount(course)}개를 준비하고 있어요. 공개되면 여기서 순서대로 들을 수 있어요.`}
          </p>
          <CourseRoadmap course={course} lessonSlugs={lessonSlugs} />
          <AdSlot size="leaderboard" className="mt-10" />
        </section>

        <div className="flex flex-col gap-5 md:self-start">
          <CourseOutcomes outcomes={course.outcomes} />

          <aside
            aria-label="수료 배지"
            className="flex items-center gap-4 rounded-card bg-bg-surface p-5"
          >
            <span
              aria-hidden="true"
              className="grid size-16 shrink-0 place-items-center rounded-card border border-border-default bg-highlight-weak text-text-tertiary opacity-70"
            >
              <Award strokeWidth={1.75} className="size-8" />
            </span>
            <div>
              <p className="text-body-sm font-semibold text-text-primary">{course.title} 수료</p>
              <p className="text-caption text-text-secondary">
                {lessonCount(course)}강을 모두 마치면 프로필에 배지가 생겨요.
              </p>
            </div>
          </aside>

          {next ? (
            <section
              aria-labelledby="next-title"
              className="rounded-card border border-border-default bg-bg-card p-5"
            >
              <p className="text-caption text-text-tertiary">다음 코스</p>
              <h2 id="next-title" className="mt-2 text-body-sm font-semibold text-text-primary">
                {next.title}
                {next.status === "coming-soon" ? " · 준비 중" : ""}
              </h2>
              <p className="mt-2 text-body-sm text-text-secondary">{next.summary}</p>
              {next.status === "coming-soon" ? (
                <Button href="/courses#course-request" variant="secondary" className="mt-4 w-full">
                  공개되면 알림 받기
                </Button>
              ) : (
                <Button href={`/courses/${next.slug}`} variant="secondary" className="mt-4 w-full">
                  코스 자세히 보기
                </Button>
              )}
            </section>
          ) : null}
        </div>
      </Container>
    </>
  );
}
