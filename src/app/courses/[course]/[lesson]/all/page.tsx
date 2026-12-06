import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { LessonHeader } from "@/components/learn/LessonHeader";
import { LessonProgressStrip } from "@/components/learn/LessonProgressStrip";
import { LessonSidebar } from "@/components/learn/LessonSidebar";
import { LessonToc } from "@/components/learn/LessonToc";
import { QuizPanel } from "@/components/learn/QuizPanel";
import { loadMdx } from "@/lib/content/mdx";
import { articleJsonLd, breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { allLessonParams, lessonCrumbs, lessonMetadata, resolveLesson, type LessonParams } from "../_data";

interface PageProps {
  params: Promise<LessonParams>;
}

/** LessonSections가 만드는 구획 id와 같은 순서 */
const TOC = [
  { id: "lesson-section-concept", label: "개념" },
  { id: "lesson-section-example", label: "예시" },
  { id: "lesson-section-practice", label: "따라 하기" },
  { id: "lesson-section-quiz", label: "확인 퀴즈" },
] as const;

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
      <Container className="py-8 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:py-12 xl:grid-cols-[260px_minmax(0,1fr)_220px]">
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
              alternate={{ href: r.path, label: "탭으로 나눠 보기" }}
              bookmark={{ id: lesson.id, href: r.path }}
            />
            <div className="mt-10">
              <Body />
              <section aria-labelledby="lesson-section-quiz" className="mt-12 scroll-mt-24">
                <h2
                  id="lesson-section-quiz"
                  className="mb-6 border-b border-border-default pb-3 text-h3 font-bold text-text-primary"
                >
                  확인 퀴즈 {lesson.quiz.length}문항
                </h2>
                <QuizPanel lessonId={lesson.id} questions={lesson.quiz} />
              </section>
            </div>
          </div>
        </article>
        <LessonToc items={TOC} />
      </Container>
    </>
  );
}
