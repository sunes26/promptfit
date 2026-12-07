import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { CourseHero } from "@/components/learn/CourseHero";
import { DiagnosticEntry } from "@/components/learn/DiagnosticEntry";
import { CourseOutcomes } from "@/components/learn/CourseOutcomes";
import { buildCourseProgressInput, toLessonRef } from "@/components/learn/course-input";
import { CourseRevisionNotice } from "@/components/learn/CourseRevisionNotice";
import type { LessonRef } from "@/components/learn/course-progress";
import { CourseRelated, type CourseRelatedLink } from "@/components/learn/CourseRelated";
import { CourseRoadmap } from "@/components/learn/CourseRoadmap";
import { NextCourseWaitlist } from "@/components/learn/NextCourseWaitlist";
import { coreMinutes, lessonCount } from "@/components/learn/course-stats";
import { AdSlot } from "@/components/ui/AdSlot";
import { getCourse, getLessons, getVisibleCourses, type CourseMeta } from "@/lib/content";
import { isCourseIndexable } from "@/lib/seo/indexable";
import { breadcrumbJsonLd, courseJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

interface PageProps {
  params: Promise<{ course: string }>;
}

/**
 * 목록에 없는 주소도 완성된 결과(notFound 포함)를 기다렸다가 보낸다. 껍데기를 먼저 200으로 보내지 않아서 첫 요청부터 404가 된다.
 * 설명: node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/ensureStatic.md
 */
export const ensureStatic = "navigation";

/**
 * loading.tsx로 Suspense 껍데기를 두면 첫 HTML의 본문이 숨겨진 조각으로 밀려 스크립트 없이는 내용이 안 보인다.
 * 그래서 주소 데이터 검증(instant-shell-url-data)은 "막혀도 되는 경로"로 끈다. ensureStatic과 별개 설정이라 함께 쓸 수 있다.
 * 설명: node_modules/next/dist/docs/messages/instant-shell-url-data.md
 */
export const instant = false;

export function generateStaticParams(): { course: string }[] {
  return getVisibleCourses().map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();
  const path = `/courses/${course.slug}`;
  return {
    title: course.title,
    description: course.description,
    alternates: { canonical: path },
    robots: isCourseIndexable(course) ? undefined : { index: false, follow: true },
    ...pageOpenGraph({ path, title: course.title, description: course.description }),
  };
}

/** 강의 중 가장 늦게 확인한 날(YYYY-MM-DD). 강의가 없으면 undefined. */
function newestVerified(lessons: readonly { lastVerified: string }[]): string | undefined {
  return lessons.reduce<string | undefined>(
    (latest, l) => (latest === undefined || l.lastVerified > latest ? l.lastVerified : latest),
    undefined,
  );
}

function relatedLinks(next: CourseMeta | undefined): CourseRelatedLink[] {
  const nextLink = next
    ? [
        {
          href: `/courses/${next.slug}`,
          label: `다음 코스: ${next.title}${next.status === "coming-soon" ? " (준비 중)" : ""}`,
        },
      ]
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
  const refs: LessonRef[] = lessons.map(toLessonRef);
  const next = course.next ? getCourse(course.next) : undefined;
  const open = course.status === "open";

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "학습 코스", path: "/courses" },
            { name: course.title, path: `/courses/${course.slug}` },
          ]),
          courseJsonLd({
            title: course.title,
            description: course.description,
            path: `/courses/${course.slug}`,
            level: course.level,
            coreMinutes: coreMinutes(course),
            parts: lessons.map((l) => ({
              name: l.title,
              path: `/courses/${course.slug}/${l.slug}`,
              minutes: l.minutes,
              isCard: l.isCard,
              track: l.track,
            })),
            outcomes: course.outcomes.map((o) => o.title),
            dateModified: newestVerified(lessons),
          }),
        ]}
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
          {open && course.slug === "beginner" ? <DiagnosticEntry lessons={refs} className="mt-4 text-body-sm text-text-secondary" /> : null}
          {open ? <CourseRevisionNotice input={buildCourseProgressInput(course, refs)} className="mt-4" /> : null}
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
