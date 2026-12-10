import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { AudienceBox } from "@/components/guide/AudienceBox";
import { GuideMeta } from "@/components/guide/GuideMeta";
import { GUIDE_GROUP_LABEL, guideGroupPath, guidePath } from "@/lib/content/guide-groups";
import { getSiteSettings } from "@/lib/site-settings-server";
import { GuideReportBox } from "@/components/guide/GuideReportBox";
import { GuideToc } from "@/components/guide/GuideToc";
import { MobileTocBar } from "@/components/guide/MobileTocBar";
import { GuideNextStep, GuideSiblingNav } from "@/components/guide/GuideRail";
import { GUIDE_GROUP_IMAGE, isPhoto } from "@/components/guide/guide-visuals";
import { Badge } from "@/components/ui/Badge";
import { RelatedLinks, type RelatedLink } from "@/components/guide/RelatedLinks";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { cn } from "@/components/ui/cn";
import { getGuide, getGuides, getPrompts, type GuideEntry } from "@/lib/content";
import { loadMdx } from "@/lib/content/mdx";
import { JsonLd, articleJsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const ARTICLE_ID = "guide-article";

interface GuidePageProps {
  params: Promise<{ tool: string; slug: string }>;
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

export function generateStaticParams(): { tool: string; slug: string }[] {
  return getGuides().map((g) => ({ tool: g.group, slug: g.slug }));
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { tool, slug } = await params;
  const guide = getGuide(tool, slug);
  if (!guide) notFound();
  const path = guidePath(guide);
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: path },
    ...pageOpenGraph({
      path,
      title: guide.title,
      description: guide.description,
      type: "article",
      modifiedTime: guide.lastVerified,
    }),
  };
}

function buildNeighbors(siblings: readonly GuideEntry[], index: number) {
  const toLink = (g: GuideEntry, hint: string): RelatedLink => ({ href: guidePath(g), label: g.title, hint });
  const prev = siblings[index - 1];
  const next = siblings[index + 1];
  return {
    previous: prev ? toLink(prev, "이전 가이드") : undefined,
    next: next ? toLink(next, "다음 가이드") : undefined,
  };
}

function buildRelated(guide: GuideEntry): RelatedLink[] {
  const links: RelatedLink[] = [];
  const prompt = getPrompts().find((p) => p.tools.some((t) => guide.tools.includes(t)));
  if (prompt) links.push({ href: `/prompts/${prompt.slug}`, label: prompt.title, hint: "프롬프트 템플릿" });
  links.push({ href: "/courses/beginner", label: "초급 코스 1강부터 따라 하기", hint: "학습 코스" });
  return links;
}

/** 시안 33:227: 묶음 사진(장식). 모바일 200px, 데스크톱 300px. */
function GuideHero({ group }: { group: GuideEntry["group"] }) {
  const image = GUIDE_GROUP_IMAGE[group];
  const photo = isPhoto(group);
  return (
    <div
      className={cn(
        "relative mt-5 h-[200px] overflow-hidden rounded-[16px] md:mt-[22px] md:h-[300px] md:rounded-[20px]",
        !photo && "bg-bg-surface",
      )}
    >
      <Image
        src={image.src}
        alt=""
        fill
        sizes="(min-width: 1024px) 992px, 100vw"
        loading="eager"
        fetchPriority="high"
        className={photo ? "object-cover" : "object-contain p-4"}
      />
    </div>
  );
}

export default async function GuidePage({ params }: GuidePageProps) {
  const { features } = await getSiteSettings();
  const { tool, slug } = await params;
  const guide = getGuide(tool, slug);
  if (!guide) notFound();

  const siblings = getGuides(guide.group);
  const index = siblings.findIndex((g) => g.slug === guide.slug);
  const { previous, next } = buildNeighbors(siblings, index);
  const Body = await loadMdx(guide.rel);
  const path = guidePath(guide);
  const groupLabel = GUIDE_GROUP_LABEL[guide.group];
  const groupPath = guideGroupPath(guide.group);

  const crumbs = [
    { label: "홈", href: "/" },
    { label: "AI 도구 가이드", href: "/guides" },
    { label: groupLabel, href: groupPath },
    { label: guide.title },
  ];

  return (
    <Container className="pb-14 pt-4 md:pb-16 md:pt-5">
      <JsonLd
        data={[
          articleJsonLd({
            title: guide.title,
            description: guide.description,
            path,
            dateModified: guide.lastVerified,
            section: groupLabel,
            keywords: [groupLabel, guide.category],
          }),
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "AI 도구 가이드", path: "/guides" },
            { name: groupLabel, path: groupPath },
            { name: guide.title, path },
          ]),
        ]}
      />
      <div id="top" className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16">
        <article id={ARTICLE_ID} className="min-w-0">
          <Breadcrumb items={crumbs} />
          <Badge variant="new" className="mt-3 md:mt-4">
            {groupLabel}
          </Badge>
          <h1 className="mt-4 text-[1.75rem] font-bold leading-[1.3] tracking-[-0.03em] text-text-primary md:mt-[22px] md:text-h1 md:leading-[1.28]">
            {guide.title}
          </h1>
          <div className="mt-4 md:mt-[22px]">
            <GuideMeta
              tools={guide.tools}
              level={guide.level}
              lastVerified={guide.lastVerified}
              time={guide.audience.time}
              bookmark={{ id: guide.id, href: path, title: guide.title }}
            />
          </div>
          <p className="mt-5 max-w-[720px] text-body text-text-primary md:text-body-lg">{guide.description}</p>
          {/* 붙어 따라오도록 글(article)의 바로 아래 자식으로 둔다. */}
          <MobileTocBar headings={guide.headings} articleId={ARTICLE_ID} className="mt-5" />
          <GuideHero group={guide.group} />
          <div className="mt-6">
            <AudienceBox who={guide.audience.who} prepare={guide.audience.prepare} time={guide.audience.time} />
          </div>

          <div className="mt-8 max-w-[760px]">
            <Body />
          </div>

          {features.error_reports ? <GuideReportBox guide={{ id: guide.id, title: guide.title, path, lastVerified: guide.lastVerified }} /> : null}

          <RelatedLinks previous={previous} next={next} related={buildRelated(guide)} />
        </article>

        <aside aria-label="목차와 다음 단계" className="hidden lg:block">
          <GuideToc headings={guide.headings} articleId={ARTICLE_ID} />
          <div className="mt-6 space-y-8">
            <GuideNextStep />
            <GuideSiblingNav groupLabel={groupLabel} siblings={siblings} currentSlug={guide.slug} />
            <AdSlot size="sidebar" />
          </div>
        </aside>
      </div>
    </Container>
  );
}
