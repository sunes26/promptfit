import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { toLessonRef } from "@/components/learn/course-input";
import { DiagnosticEntry } from "@/components/learn/DiagnosticEntry";
import { ExperiencedPath, type ExperiencedDestination } from "@/components/learn/ExperiencedPath";
import {
  collectSafetyCards,
  EXPECTED_SAFETY_CARDS,
  EXPERIENCED_COURSE,
  EXPERIENCED_SHORTCUTS,
  EXPERIENCED_START,
  resolveLesson,
  type ExperiencedTarget,
} from "@/components/learn/safety-gate";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getCourse, getLessons, getVisibleCourses } from "@/lib/content";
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
 * 그래서 주소 데이터 검증(instant-shell-url-data)은 "막혀도 되는 경로"로 끈다.
 * 설명: node_modules/next/dist/docs/messages/instant-shell-url-data.md
 */
export const instant = false;

/** 경험자 경로는 초급 코스에만 있다. 공개된 초급이 없으면 만들 주소가 없다. */
export function generateStaticParams(): { course: string }[] {
  return getVisibleCourses()
    .filter((c) => c.slug === EXPERIENCED_COURSE && c.status === "open")
    .map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course || course.slug !== EXPERIENCED_COURSE) notFound();
  const title = "이미 써 봤어요";
  const description = `AI를 써 본 분을 위한 ${course.title} 지름길이에요. 안전 카드 2장을 먼저 보고 필요한 강의로 바로 가요.`;
  // 코스 소개와 겹치는 안내 페이지라 검색에는 올리지 않는다(결정 12). canonical은 두지 않는다.
  return {
    title,
    description,
    robots: { index: false, follow: true },
    ...pageOpenGraph({ path: `/courses/${course.slug}/experienced`, title, description }),
  };
}

export default async function ExperiencedPage({ params }: PageProps) {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course || course.slug !== EXPERIENCED_COURSE || course.status !== "open") notFound();

  const lessons = getLessons(course.slug).map((l) => ({ ...toLessonRef(l), safetyCard: l.safetyCard }));
  const cards = collectSafetyCards(lessons).map(toLessonRef);
  const destination = (t: ExperiencedTarget): ExperiencedDestination => {
    const found = resolveLesson(lessons, t.id);
    return { fallbackLabel: t.fallbackLabel, ...(found ? { lesson: toLessonRef(found) } : {}) };
  };

  return (
    <Container className="py-8 md:py-12">
      <Breadcrumb
        items={[
          { label: "학습 코스", href: "/courses" },
          { label: course.title, href: `/courses/${course.slug}` },
          { label: "이미 써 봤어요" },
        ]}
      />
      <div className="mt-8 max-w-[760px]">
        <h1 className="text-h2 font-bold text-text-primary md:text-h1">이미 써 봤어요</h1>
        <p className="mt-3 text-body-lg text-text-secondary">
          AI를 써 본 적이 있다면 앞부분은 건너뛰어도 돼요. 대신 안전 카드 2장만 먼저 보고, 필요한 강의로 바로 가요.
        </p>
        <DiagnosticEntry lessons={lessons} className="mt-3 text-body text-text-secondary" />
        <div className="mt-10">
          <ExperiencedPath
            courseSlug={course.slug}
            courseTitle={course.title}
            cards={cards}
            missingCards={Math.max(0, EXPECTED_SAFETY_CARDS - cards.length)}
            start={destination(EXPERIENCED_START)}
            shortcuts={EXPERIENCED_SHORTCUTS.map(destination)}
          />
        </div>
      </div>
    </Container>
  );
}
