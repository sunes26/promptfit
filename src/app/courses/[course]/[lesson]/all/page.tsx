import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { toLessonRef } from "@/components/learn/course-input";
import { LessonProvider } from "@/components/learn/LessonContext";
import { LessonHeader } from "@/components/learn/LessonHeader";
import { LessonOutcomes } from "@/components/learn/LessonOutcomes";
import { LessonProgressStrip } from "@/components/learn/LessonProgressStrip";
import { v2PageComponents } from "@/components/learn/LessonSectionsV2";
import { LessonSidebar } from "@/components/learn/LessonSidebar";
import { LessonToc } from "@/components/learn/LessonToc";
import { LessonNotices } from "@/components/learn/LessonNotices";
import { PrerequisiteNote } from "@/components/learn/PrerequisiteNote";
import { QuizPanel } from "@/components/learn/QuizPanel";
import { loadMdx } from "@/lib/content/mdx";
import { articleJsonLd, breadcrumbJsonLd, JsonLd, lessonLearningInput } from "@/lib/seo/jsonld";
import {
  allLessonParams,
  lessonCrumbs,
  lessonKeywords,
  lessonMetadata,
  resolveLesson,
  type LessonParams,
} from "../_data";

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

/** 규격 v2 구획(LessonSectionsV2)이 만드는 id와 같은 순서. 더 보기는 해 보기 안에서 열려 있다. */
const TOC_V2 = [
  { id: "lesson-section-today", label: "오늘 할 일" },
  { id: "lesson-section-practice", label: "해 보기" },
  { id: "lesson-section-check", label: "확인 3분" },
  { id: "lesson-section-quiz", label: "확인 퀴즈" },
] as const;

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
  const v2 = lesson.layout === "v2";
  const coreRefs = r.lessons.filter((l) => l.track !== "optional").map(toLessonRef);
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
            keywords: lessonKeywords(r),
            learning: lessonLearningInput(lesson),
            teaches: lesson.outcomes,
            course: { name: course.title, path: `/courses/${course.slug}`, level: course.level },
          }),
          breadcrumbJsonLd(crumbs),
        ]}
      />
      <LessonProgressStrip course={course} lessons={r.lessons} currentSlug={lesson.slug} />
      <Container className="py-8 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:py-12 xl:grid-cols-[260px_minmax(0,1fr)_220px]">
        <LessonSidebar variant="aside" course={course} lessons={r.lessons} currentSlug={lesson.slug} />
        <article className="min-w-0">
          <div className="max-w-[760px]">
            <LessonNotices>
              <PrerequisiteNote courseSlug={course.slug} coreLessons={coreRefs} currentId={lesson.id} />
            </LessonNotices>
            <LessonHeader
              title={lesson.title}
              description={lesson.description}
              order={lesson.order}
              total={r.total}
              minutes={lesson.minutes}
              quizCount={lesson.quiz.length}
              lastVerified={lesson.lastVerified}
              level={course.level}
              code={lesson.code}
              track={lesson.track}
              v2={
                v2
                  ? {
                      readMinutes: lesson.readMinutes ?? 0,
                      practiceMinutes: lesson.practiceMinutes ?? 0,
                      isCard: lesson.isCard,
                      safetyCard: lesson.safetyCard,
                      needsPaid: lesson.needsPaid,
                      freeAlternative: lesson.freeAlternative,
                    }
                  : undefined
              }
              alternate={{ href: r.path, label: "탭으로 나눠 보기" }}
              bookmark={{ id: lesson.id, href: r.path }}
            />
            <LessonOutcomes outcomes={lesson.outcomes} />
            <div className="mt-10">
              <LessonProvider
                value={{
                  courseId: course.id,
                  lesson: toLessonRef(lesson),
                  savePoints: lesson.savePoints,
                }}
              >
                <Body components={v2 ? v2PageComponents() : undefined} />
              </LessonProvider>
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
        <LessonToc items={v2 ? TOC_V2 : TOC} />
      </Container>
    </>
  );
}
