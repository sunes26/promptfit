import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { CourseRequestBlock } from "@/components/home/CourseRequestBlock";
import { Hero } from "@/components/home/Hero";
import { LearnCards, type CourseFacts } from "@/components/home/LearnCards";
import { NoticeBar, type Notice } from "@/components/home/NoticeBar";
import { PromptLibrary } from "@/components/home/PromptLibrary";
import { SpecialFeatures } from "@/components/home/SpecialFeatures";
import { StartCta } from "@/components/home/StartCta";
import { TemplateRail, type RailItem } from "@/components/home/TemplateRail";
import { ToolStrip, type ToolGuideCounts } from "@/components/home/ToolStrip";
import { FEATURED_PROMPTS, featureFirst } from "@/components/home/prompt-images";
import { lessonLabel } from "@/components/learn/lesson-label";
import { AdSlot } from "@/components/ui/AdSlot";
import {
  getCourse,
  getGuides,
  getLessons,
  getPrompts,
  type CourseMeta,
  type GuideEntry,
  type PromptEntry,
} from "@/lib/content";
import { guidePath } from "@/lib/content/guide-groups";
import { JsonLd, absoluteUrl, websiteJsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
  ...pageOpenGraph({ path: "/", title: SITE.title, description: SITE.description }),
};

const COURSE = "beginner";

function organizationJsonLd(): object {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    alternateName: SITE.nameEn,
    url: SITE.url,
    logo: absoluteUrl("/icon.svg"),
  };
}

function toolGuideCounts(guides: readonly GuideEntry[]): ToolGuideCounts {
  const count = (group: GuideEntry["group"]): number => guides.filter((g) => g.group === group).length;
  return { chatgpt: count("chatgpt"), claude: count("claude"), gemini: count("gemini") };
}

function courseFacts(course: CourseMeta | undefined): CourseFacts | undefined {
  // 홈의 수치는 수료 기준인 코어 강의만 센다(선택 트랙 제외).
  const outline = (course?.outline ?? []).filter((o) => o.track !== "optional");
  if (outline.length === 0) return undefined;
  return {
    lessons: outline.length,
    quizzes: outline.reduce((sum, o) => sum + o.quizCount, 0),
    minutes: outline.reduce((sum, o) => sum + o.minutes, 0),
  };
}

function latestNotice(guides: readonly GuideEntry[]): Notice | undefined {
  const g = guides[0]; // getGuides()는 lastVerified 최신순
  return g
    ? { href: guidePath(g), text: `「${g.title}」 가이드 내용을 다시 확인했어요`, date: g.lastVerified }
    : undefined;
}

function templateItems(prompts: readonly PromptEntry[]): RailItem[] {
  return prompts.map((p) => ({
    key: p.slug,
    href: `/prompts/${p.slug}`,
    title: p.title,
    meta: `${p.category} · 템플릿`,
    text: p.description,
    foot: "복사 가능",
    avatarSlug: p.slug,
  }));
}

export default function HomePage() {
  const course = getCourse(COURSE);
  const lessons = getLessons(COURSE);
  const guides = getGuides();
  const prompts = featureFirst(getPrompts(), FEATURED_PROMPTS);
  const facts = courseFacts(course);

  const lessonByOrder = new Map(lessons.map((l) => [l.order, l]));
  const hrefFor = (order: number): string => {
    const l = lessonByOrder.get(order);
    return l ? `/courses/${COURSE}/${l.slug}` : `/courses/${COURSE}`;
  };

  const lessonItems: RailItem[] = (course?.outline ?? [])
    .filter((o) => o.track !== "optional")
    .map((o) => ({
      key: `lesson-${o.order}`,
      href: hrefFor(o.order),
      title: o.title,
      meta: `${course?.title ?? "초급 코스"} · ${lessonLabel(o)}`,
      text: o.goal,
      foot: `약 ${o.minutes}분 · 퀴즈 ${o.quizCount}문항`,
      order: o.order,
    }));

  const badge = facts
    ? `초급 코스 ${facts.lessons}강 · 템플릿 ${prompts.length}개 무료 공개`
    : `템플릿 ${prompts.length}개 무료 공개`;

  return (
    <>
      <JsonLd data={[websiteJsonLd(), organizationJsonLd()]} />
      <Hero firstLessonHref={hrefFor(1)} badge={badge} />
      <LearnCards
        course={facts}
        promptCount={prompts.length}
        courseHref={`/courses/${COURSE}`}
        quizHref={`${hrefFor(1)}#quiz`}
      />
      <NoticeBar notice={latestNotice(guides)} />
      <PromptLibrary
        prompts={prompts.map((p) => ({
          slug: p.slug,
          title: p.title,
          description: p.description,
          category: p.category,
          blankCount: p.variables.length,
        }))}
      />
      <TemplateRail templates={templateItems(prompts)} lessons={lessonItems} />
      <SpecialFeatures />
      <Container className="pb-12">
        <AdSlot size="leaderboard" className="mx-auto" />
      </Container>
      <StartCta href={hrefFor(1)} />
      <Container className="pb-12 md:pb-16">
        <CourseRequestBlock />
      </Container>
      <ToolStrip guideCounts={toolGuideCounts(guides)} />
    </>
  );
}
