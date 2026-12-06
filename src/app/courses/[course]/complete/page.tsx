import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { CourseCompleteView } from "@/components/learn/CourseCompleteView";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getCourse, getCourses, getLessons } from "@/lib/content";
import { SITE } from "@/lib/site";

interface PageProps {
  params: Promise<{ course: string }>;
}

export function generateStaticParams(): { course: string }[] {
  const open = getCourses().filter((c) => c.status === "open");
  return open.map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course) return {};
  return {
    title: `${course.title} 수료`,
    description: `${course.title}를 마친 뒤 수료 배지와 학습 요약을 확인해요.`,
    alternates: { canonical: `/courses/${course.slug}/complete` },
    robots: { index: false, follow: true },
  };
}

export default async function CourseCompletePage({ params }: PageProps) {
  const { course: slug } = await params;
  const course = getCourse(slug);
  if (!course || course.status !== "open") notFound();

  const lessons = getLessons(course.slug).map((l) => ({
    id: l.id,
    slug: l.slug,
    title: l.title,
    order: l.order,
  }));
  const nextMeta = course.next ? getCourse(course.next) : undefined;
  const next = nextMeta
    ? {
        id: nextMeta.id,
        slug: nextMeta.slug,
        title: nextMeta.title,
        summary: nextMeta.summary,
        open: nextMeta.status === "open",
        level: nextMeta.level,
        lessonCount: nextMeta.outline.length,
      }
    : undefined;

  return (
    <Container className="py-8 md:py-12">
      <Breadcrumb
        baseUrl={SITE.url}
        items={[
          { label: "학습 코스", href: "/courses" },
          { label: course.title, href: `/courses/${course.slug}` },
          { label: "수료" },
        ]}
      />
      <div className="mt-8 md:mt-12">
        <CourseCompleteView
          input={{
            courseId: course.slug,
            courseSlug: course.slug,
            courseTitle: course.title,
            total: course.outline.length,
            orders: course.outline.map((o) => o.order),
            lessons,
          }}
          outline={course.outline.map((o) => ({ order: o.order, title: o.title, quizCount: o.quizCount }))}
          next={next}
        />
      </div>
    </Container>
  );
}
