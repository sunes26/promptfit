import type { Metadata } from "next";
import { LessonHeader } from "@/components/learn/LessonHeader";
import { LessonSidebar } from "@/components/learn/LessonSidebar";
import { QuizPanel } from "@/components/learn/QuizPanel";
import { loadMdx } from "@/lib/content/mdx";
import { articleJsonLd, breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { allLessonParams, lessonCrumbs, lessonMetadata, resolveLesson, type LessonParams } from "../_data";

interface PageProps {
  params: Promise<LessonParams>;
}

export function generateStaticParams(): LessonParams[] {
  return allLessonParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { course, lesson } = await params;
  // canonical은 탭 보기 주소로 모은다.
  return lessonMetadata(resolveLesson(course, lesson), " (한 페이지로 보기)");
}

export default async function LessonAllPage({ params }: PageProps) {
  const { course: courseSlug, lesson: lessonSlug } = await params;
  const r = resolveLesson(courseSlug, lessonSlug);
  const { course, lesson } = r;
  const Body = await loadMdx(lesson.rel.replace(/\.mdx$/, ""));
  const crumbs = lessonCrumbs(r, { name: "한 페이지로 보기", path: `${r.path}/all` });

  return (
    <div className="lg:flex">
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
      <LessonSidebar variant="aside" course={course} lessons={r.lessons} currentSlug={lesson.slug} />
      <article className="min-w-0 flex-1 px-5 py-8 md:px-8 lg:px-10">
        <div className="mx-auto max-w-[968px]">
          <LessonSidebar variant="inline" course={course} lessons={r.lessons} currentSlug={lesson.slug} />
          <LessonHeader
            title={lesson.title}
            description={lesson.description}
            order={lesson.order}
            total={r.total}
            minutes={lesson.minutes}
            quizCount={lesson.quiz.length}
            lastVerified={lesson.lastVerified}
            crumbs={crumbs}
            alternate={{ href: r.path, label: "탭으로 나눠 보기" }}
            bookmark={{ id: lesson.id, href: r.path }}
          />
          <div className="mt-10">
            <Body />
            <section aria-labelledby="lesson-section-quiz" className="mt-12">
              <h2
                id="lesson-section-quiz"
                className="mb-6 border-b border-border-default pb-3 text-h3 font-semibold text-text-primary"
              >
                확인 퀴즈 {lesson.quiz.length}문항
              </h2>
              <QuizPanel lessonId={lesson.id} questions={lesson.quiz} />
            </section>
          </div>
        </div>
      </article>
    </div>
  );
}
