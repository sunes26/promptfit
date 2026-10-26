import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { CourseRequestBlock } from "@/components/home/CourseRequestBlock";
import { CourseSection, type CourseRow } from "@/components/home/CourseSection";
import { GuideSection } from "@/components/home/GuideSection";
import { Hero } from "@/components/home/Hero";
import { PromptTeaser } from "@/components/home/PromptTeaser";
import { StartSteps, type StartStep } from "@/components/home/StartSteps";
import { AdSlot } from "@/components/ui/AdSlot";
import { getCourse, getGuides, getLessons, getPrompts } from "@/lib/content";
import { JsonLd, absoluteUrl, websiteJsonLd } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", title: SITE.title, description: SITE.description },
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

export default function HomePage() {
  const course = getCourse(COURSE);
  const lessons = getLessons(COURSE);
  const guides = getGuides();
  const prompts = getPrompts();

  const outline = course?.outline ?? [];
  const totalLessons = outline.length;
  const totalQuiz = outline.reduce((sum, o) => sum + o.quizCount, 0);
  const totalMinutes = outline.reduce((sum, o) => sum + o.minutes, 0);

  const lessonByOrder = new Map(lessons.map((l) => [l.order, l]));
  const hrefFor = (order: number): string => {
    const l = lessonByOrder.get(order);
    return l ? `/courses/${COURSE}/${l.slug}` : `/courses/${COURSE}`;
  };

  const rows: CourseRow[] = outline.slice(0, 4).map((o) => ({
    order: o.order,
    title: o.title,
    minutes: o.minutes,
    quizCount: o.quizCount,
    href: hrefFor(o.order),
  }));

  const first = outline[0];
  const steps: StartStep[] = [
    {
      title: "초급 코스 1강 듣기",
      text: first ? `${first.goal}` : "AI가 뭘 잘하고 못하는지 알아봐요",
      href: hrefFor(1),
      linkLabel: "1강 보기",
      time: first ? `약 ${first.minutes}분` : "약 6분",
    },
    {
      title: "내 AI 도구 고르기",
      text: "내가 쓸 AI 도구의 가이드를 골라요",
      href: "/guides",
      linkLabel: "도구 가이드 보기",
      time: "약 1분",
    },
    {
      title: "템플릿 하나 써 보기",
      text: "빈칸만 채워 ChatGPT에 붙여 넣어 봐요",
      href: "/prompts",
      linkLabel: "템플릿 보기",
      time: "약 3분",
    },
  ];

  const stats = `초급 코스 ${totalLessons}강 · 퀴즈 ${totalQuiz}문항 · 약 ${totalMinutes}분 · 가이드 ${guides.length}편 · 템플릿 ${prompts.length}개 · 가입 없이 무료`;

  return (
    <>
      <JsonLd data={[websiteJsonLd(), organizationJsonLd()]} />
      <Hero
        firstLessonHref={hrefFor(1)}
        previewLesson={lessonByOrder.get(3)}
        stats={stats}
        quickLinks={prompts.slice(0, 4).map((p) => ({ label: p.title, href: `/prompts/${p.slug}` }))}
      />
      <StartSteps steps={steps} />
      {course ? (
        <CourseSection
          rows={rows}
          total={totalLessons}
          summary={course.description}
          meta={`${totalLessons}강 · 퀴즈 ${totalQuiz}문항 · 약 ${totalMinutes}분 · 무료`}
        />
      ) : null}
      <GuideSection
        totalCount={guides.length}
        groups={[...new Set(guides.map((g) => g.group))]}
        rows={guides.slice(0, 4).map((g) => ({
          group: g.group,
          tools: g.tools,
          slug: g.slug,
          title: g.title,
          level: g.level,
          lastVerified: g.lastVerified,
        }))}
      />
      <Container>
        <AdSlot size="leaderboard" className="mx-auto" />
      </Container>
      <PromptTeaser
        rows={prompts.slice(0, 3).map((p) => ({ slug: p.slug, title: p.title, description: p.description }))}
      />
      <Container className="pb-12 md:pb-16">
        <CourseRequestBlock />
      </Container>
    </>
  );
}
