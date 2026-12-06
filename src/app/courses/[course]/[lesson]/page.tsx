import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { LessonHeader } from "@/components/learn/LessonHeader";
import { LessonProgressStrip } from "@/components/learn/LessonProgressStrip";
import { panelComponents } from "@/components/learn/LessonSections";
import { LessonSidebar } from "@/components/learn/LessonSidebar";
import { LessonView } from "@/components/learn/LessonView";
import { AdSlot } from "@/components/ui/AdSlot";
import { loadMdx } from "@/lib/content/mdx";
import { articleJsonLd, breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { allLessonParams, lessonCrumbs, lessonMetadata, resolveLesson, type LessonParams } from "./_data";

interface PageProps {
  params: Promise<LessonParams>;
}

export function generateStaticParams(): LessonParams[] {
  return allLessonParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course, lesson } = await params;
  return lessonMetadata(resolveLesson(course, lesson));
}

export default async function LessonPage({ params }: PageProps) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const r = resolveLesson(courseSlug, lessonSlug);
  const { course, lesson } = r;
  const Body = await loadMdx(lesson.rel.replace(/\.mdx$/, ""));
  const crumbs = lessonCrumbs(r);

  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({
            title: lesson.title,
            description: lesson.description,
            path: r.path,
            dateModified: lesson.lastVerified,
            section: course.title,
            keywords: lesson.outcomes,
          }),
          breadcrumbJsonLd(crumbs),
        ]}
      />
      <LessonProgressStrip course={course} lessons={r.lessons} currentSlug={lesson.slug} />
      <Container className="py-8 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:py-12">
        <LessonSidebar variant="aside" course={course} lessons={r.lessons} currentSlug={lesson.slug} />
        <article className="min-w-0">
          <div className="max-w-[760px]">
            <LessonHeader
              title={lesson.title}
              description={lesson.description}
              order={lesson.order}
              total={r.total}
              minutes={lesson.minutes}
              quizCount={lesson.quiz.length}
              lastVerified={lesson.lastVerified}
              level={course.level}
              alternate={{ href: `${r.path}/all`, label: "한 페이지로 보기" }}
              bookmark={{ id: lesson.id, href: r.path }}
            />
            <div className="mt-8">
              <LessonView
                course={{ id: course.id, slug: course.slug, title: course.title }}
                lesson={{ id: lesson.id, slug: lesson.slug, title: lesson.title, order: lesson.order }}
                lessonIds={r.lessons.map((l) => l.id)}
                totalLessons={r.total}
                questions={lesson.quiz}
                nextLesson={r.next}
                panels={{
                  concept: (
                    <>
                      <Body components={panelComponents("concept")} />
                      <AdSlot size="leaderboard" />
                    </>
                  ),
                  example: <Body components={panelComponents("example")} />,
                  practice: <Body components={panelComponents("practice")} />,
                }}
              />
            </div>
          </div>
        </article>
      </Container>
    </>
  );
}
