import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { toLessonRef } from "@/components/learn/course-input";
import { LessonProvider } from "@/components/learn/LessonContext";
import { LessonHeader } from "@/components/learn/LessonHeader";
import { LessonOutcomes } from "@/components/learn/LessonOutcomes";
import { LessonNotices } from "@/components/learn/LessonNotices";
import { LessonProgressStrip } from "@/components/learn/LessonProgressStrip";
import { panelComponents } from "@/components/learn/LessonSections";
import { panelComponentsV2 } from "@/components/learn/LessonSectionsV2";
import { LessonSidebar } from "@/components/learn/LessonSidebar";
import { SafetyGateBanner } from "@/components/learn/SafetyGateBanner";
import { safetyGateCards } from "@/components/learn/safety-gate";
import { LessonVideo } from "@/components/learn/LessonVideo";
import { LessonView } from "@/components/learn/LessonView";
import { PrerequisiteNote } from "@/components/learn/PrerequisiteNote";
import { AdSlot } from "@/components/ui/AdSlot";
import { loadMdx } from "@/lib/content/mdx";
import { lessonVideoId } from "@/lib/video/lesson-videos";
import { articleJsonLd, breadcrumbJsonLd, JsonLd, lessonLearningInput } from "@/lib/seo/jsonld";
import {
  allLessonParams,
  lessonCrumbs,
  lessonKeywords,
  lessonMetadata,
  resolveLesson,
  type LessonParams,
} from "./_data";

interface PageProps {
  params: Promise<LessonParams>;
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
  const v2 = lesson.layout === "v2";
  const videoId = lessonVideoId(course.slug, lesson.slug, lesson.videoId);
  const video = videoId ? <LessonVideo videoId={videoId} title={lesson.title} /> : null;
  const coreLessons = r.lessons.filter((l) => l.track !== "optional");
  const coreRefs = coreLessons.map(toLessonRef);
  const gateCards = safetyGateCards(r.lessons, lesson).map(toLessonRef);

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
      <Container className="py-8 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:py-12">
        <LessonSidebar variant="aside" course={course} lessons={r.lessons} currentSlug={lesson.slug} />
        <article className="min-w-0">
          <div className="max-w-[760px]">
            <LessonNotices>
              {gateCards.length > 0 ? <SafetyGateBanner courseSlug={course.slug} cards={gateCards} /> : null}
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
              alternate={{ href: `${r.path}/all`, label: "한 페이지로 보기" }}
              bookmark={{ id: lesson.id, href: r.path }}
            />
            <LessonOutcomes outcomes={lesson.outcomes} />
            <div className="mt-8">
              <LessonProvider
                value={{
                  courseId: course.id,
                  lesson: toLessonRef(lesson),
                  savePoints: lesson.savePoints,
                }}
              >
                <LessonView
                  layout={lesson.layout}
                  course={{ id: course.id, slug: course.slug, title: course.title }}
                  lesson={toLessonRef(lesson)}
                  lessonIds={coreLessons.map((l) => l.id)}
                  lessonRefs={coreLessons.map((l) => ({ id: l.id, legacyIds: l.legacyIds }))}
                  totalLessons={r.total}
                  questions={lesson.quiz}
                  nextLesson={r.next}
                  panels={
                    v2
                      ? {
                          today: (
                            <>
                              {video}
                              <Body components={panelComponentsV2("today")} />
                              <AdSlot size="leaderboard" />
                            </>
                          ),
                          practice: <Body components={panelComponentsV2("practice")} />,
                          check: <Body components={panelComponentsV2("check")} />,
                        }
                      : {
                          concept: (
                            <>
                              {video}
                              <Body components={panelComponents("concept")} />
                              <AdSlot size="leaderboard" />
                            </>
                          ),
                          example: <Body components={panelComponents("example")} />,
                          practice: <Body components={panelComponents("practice")} />,
                        }
                  }
                />
              </LessonProvider>
            </div>
          </div>
        </article>
      </Container>
    </>
  );
}
