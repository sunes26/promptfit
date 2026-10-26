import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { CourseCard } from "@/components/learn/CourseCard";
import { ContinueBand } from "@/components/learn/ContinueBand";
import { CourseRequestSection } from "@/components/learn/CourseRequestSection";
import { AdSlot } from "@/components/ui/AdSlot";
import type { LessonRef } from "@/components/learn/course-progress";
import { getCourses, getLessons, type PublicLesson } from "@/lib/content";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";

const DESCRIPTION = "초급에서 고급까지 한 길로 이어서 배워요. 모든 강의는 무료예요.";

export const metadata: Metadata = {
  title: "학습 코스",
  description: DESCRIPTION,
  alternates: { canonical: "/courses" },
  openGraph: { type: "website", title: "학습 코스", description: DESCRIPTION, url: "/courses" },
};

function toRef(l: PublicLesson): LessonRef {
  return { id: l.id, slug: l.slug, title: l.title, order: l.order };
}

const STEPS = ["개념", "예시", "따라 하기", "확인 퀴즈"] as const;

export default function CoursesPage() {
  const courses = getCourses();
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
      <Container className="pb-10 pt-10 md:pt-14">
        <h1 className="text-h2 font-bold text-text-primary md:text-h1">학습 코스</h1>
        <p className="mt-3 text-body text-text-secondary">{DESCRIPTION}</p>

        {first && startHref ? (
          <ContinueBand
            input={{
              courseId: first.slug,
              courseSlug: first.slug,
              courseTitle: first.title,
              total: first.outline.length,
              orders: first.outline.map((o) => o.order),
              lessons: firstLessons.map(toRef),
            }}
            levelLabel={first.level}
            courseTotal={courses.length}
            startHref={startHref}
          />
        ) : null}

        <section aria-labelledby="courses-title" className="mt-12">
          <h2 id="courses-title" className="text-h2 font-bold text-text-primary">
            코스
          </h2>
          <p className="mt-2 text-body-sm text-text-secondary">
            초급부터 차례로 들어요. 카드를 누르면 코스의 로드맵과 수료 후 할 수 있는 것을 볼 수 있어요.
          </p>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {courses.map((course) => (
              <CourseCard
                key={course.slug}
                course={course}
                lessons={course.slug === first?.slug ? firstLessons.map(toRef) : undefined}
              />
            ))}
          </div>
        </section>

        <div className="mt-8 flex flex-col gap-2 rounded-card border border-border-default px-5 py-4 md:flex-row md:items-center md:justify-between">
          <p className="flex flex-wrap items-center gap-2 text-body-sm text-text-primary">
            <strong className="font-semibold">강의 하나는 탭 4개로 끝나요</strong>
            {STEPS.map((step, i) => (
              <span key={step} className="flex items-center gap-2">
                {i > 0 ? (
                  <span aria-hidden="true" className="text-text-tertiary">
                    ›
                  </span>
                ) : null}
                <span className="rounded-control bg-bg-surface px-2 py-0.5 text-caption">{step}</span>
              </span>
            ))}
          </p>
          <p className="text-caption text-text-secondary">퀴즈를 모두 맞히면 강의 완료</p>
        </div>

        <AdSlot size="leaderboard" className="mt-8" />
      </Container>

      <CourseRequestSection />
    </>
  );
}
