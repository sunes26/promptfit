import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { CourseCompleteView } from "@/components/learn/CourseCompleteView";
import { buildCourseProgressInput, coreOutline, toLessonRef } from "@/components/learn/course-input";
import { lessonCount } from "@/components/learn/course-stats";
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
 * 그래서 주소 데이터 검증(instant-shell-url-data)은 "막혀도 되는 경로"로 끈다. ensureStatic과 별개 설정이라 함께 쓸 수 있다.
 * 설명: node_modules/next/dist/docs/messages/instant-shell-url-data.md
 */
export const instant = false;

export function generateStaticParams(): { course: string }[] {
  const open = getVisibleCourses().filter((c) => c.status === "open");
  return open.map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();
  const title = `${course.title} 수료`;
  const description = `${course.title}를 마친 뒤 수료 배지와 학습 요약을 확인해요.`;
  // noindex 쪽이라 canonical은 두지 않는다.
  return {
    title,
    description,
    robots: { index: false, follow: true },
    ...pageOpenGraph({ path: `/courses/${course.slug}/complete`, title, description }),
  };
}

export default async function CourseCompletePage({ params }: PageProps) {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course || course.status !== "open") notFound();

  const lessons = getLessons(course.slug).map(toLessonRef);
  const nextMeta = course.next ? getCourse(course.next) : undefined;
  const next = nextMeta
    ? {
        id: nextMeta.id,
        slug: nextMeta.slug,
        title: nextMeta.title,
        summary: nextMeta.summary,
        open: nextMeta.status === "open",
        level: nextMeta.level,
        lessonCount: lessonCount(nextMeta),
      }
    : undefined;

  return (
    <Container className="py-8 md:py-12">
      <Breadcrumb
        items={[
          { label: "학습 코스", href: "/courses" },
          { label: course.title, href: `/courses/${course.slug}` },
          { label: "수료" },
        ]}
      />
      <div className="mt-8 md:mt-12">
        <CourseCompleteView
          input={buildCourseProgressInput(course, lessons)}
          outline={coreOutline(course).map((o) => ({
            order: o.order,
            title: o.title,
            quizCount: o.quizCount,
            ...(o.code !== undefined ? { code: o.code } : {}),
          }))}
          next={next}
        />
      </div>
    </Container>
  );
}
