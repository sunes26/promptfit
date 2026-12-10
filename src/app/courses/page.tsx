import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/site-settings-server";
import { Container } from "@/components/layout/Container";
import { ContinueBand } from "@/components/learn/ContinueBand";
import { CourseCard } from "@/components/learn/CourseCard";
import { DiagnosticEntry } from "@/components/learn/DiagnosticEntry";
import { CourseRequestSection } from "@/components/learn/CourseRequestSection";
import { buildCourseProgressInput, toLessonRef } from "@/components/learn/course-input";
import type { LessonRef } from "@/components/learn/course-progress";
import { courseMetaParts } from "@/components/learn/course-stats";
import { AdSlot } from "@/components/ui/AdSlot";
import { getLessons, getVisibleCourses, type PublicLesson } from "@/lib/content";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const DESCRIPTION =
  "AI를 처음 쓰는 분부터 팀의 AI 시스템을 맡은 분까지, 초급·중급·고급·전문가 네 코스가 모두 열려 있어요. 좋은 질문 쓰는 법부터 업무 자동화, AI 시스템 평가와 운영까지 무료로 배워요.";

export const metadata: Metadata = {
  title: "학습 코스",
  description: DESCRIPTION,
  alternates: { canonical: "/courses" },
  ...pageOpenGraph({ path: "/courses", title: "학습 코스", description: DESCRIPTION }),
};

const toRef = (l: PublicLesson): LessonRef => toLessonRef(l);

export default async function CoursesPage() {
  const { features } = await getSiteSettings();
  const courses = getVisibleCourses();
  const first = courses.find((c) => c.status === "open");
  const firstLessons = first ? getLessons(first.slug) : [];
  const firstLesson = firstLessons[0];
  const startHref = first && firstLesson ? `/courses/${first.slug}/${firstLesson.slug}` : undefined;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "학습 코스", path: "/courses" },
        ])}
      />
      <Container className="pb-16 pt-5 md:pb-[72px]">
        <header className="flex flex-col gap-3 pb-7">
          <p className="text-body-sm font-bold text-teal-strong">코스</p>
          <h1 className="text-h2 font-bold text-text-primary md:text-h1">처음부터 차근차근 배워요</h1>
          <p className="max-w-[700px] text-body text-text-secondary">
            짧은 강의와 퀴즈로 이어지는 코스예요. 순서대로 따라가면 프롬프트 쓰는 감각이 생겨요. 모든 강의는
            무료예요.
          </p>
          <DiagnosticEntry lessons={firstLessons.map(toRef)} />
        </header>

        {first && startHref ? (
          <ContinueBand
            input={buildCourseProgressInput(first, firstLessons.map(toRef))}
            levelLabel={first.level}
            courseTotal={courses.length}
            startHref={startHref}
            meta={[first.title, ...courseMetaParts(first)].join(" · ")}
          />
        ) : null}

        <section aria-labelledby="courses-title" className="mt-10">
          <h2 id="courses-title" className="sr-only">
            전체 코스
          </h2>
          <div className="grid gap-5 md:grid-cols-3 md:gap-6">
            {/* 첫 카드는 모바일의 LCP, 세 카드 모두 데스크톱 첫 화면에 들어온다. */}
            {courses.map((course, index) => (
              <CourseCard
                key={course.slug}
                eager
                lcp={index === 0}
                course={course}
                lessons={course.slug === first?.slug ? firstLessons.map(toRef) : undefined}
              />
            ))}
          </div>
        </section>

        <AdSlot size="leaderboard" className="mt-12" />

        {features.course_requests ? <CourseRequestSection className="mt-12 md:mt-16" /> : null}
      </Container>
    </>
  );
}
