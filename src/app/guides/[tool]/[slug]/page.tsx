import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { AudienceBox } from "@/components/guide/AudienceBox";
import { GuideMeta, formatDate } from "@/components/guide/GuideMeta";
import { GUIDE_GROUP_LABEL, guideGroupPath, guidePath } from "@/lib/content/guide-groups";
import { ErrorReportButton } from "@/components/guide/ErrorReportButton";
import { GuideToc } from "@/components/guide/GuideToc";
import { MobileTocBar } from "@/components/guide/MobileTocBar";
import { RelatedLinks, type RelatedLink } from "@/components/guide/RelatedLinks";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { cn } from "@/components/ui/cn";
import { getGuide, getGuides, getPrompts, type GuideEntry } from "@/lib/content";
import { loadMdx } from "@/lib/content/mdx";
import { JsonLd, articleJsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";

const ARTICLE_ID = "guide-article";

interface GuidePageProps {
  params: Promise<{ tool: string; slug: string }>;
}

export function generateStaticParams(): { tool: string; slug: string }[] {
  return getGuides().map((g) => ({ tool: g.group, slug: g.slug }));
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { tool, slug } = await params;
  const guide = getGuide(tool, slug);
  if (!guide) return {};
  const path = guidePath(guide);
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: path,
      siteName: SITE.name,
      modifiedTime: guide.lastVerified,
    },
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

export default async function GuidePage({ params }: GuidePageProps) {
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
    <Container className="py-8 md:py-12">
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
      <MobileTocBar headings={guide.headings} articleId={ARTICLE_ID} />
      <div
        id="top"
        className={cn(
          "grid gap-10 lg:grid-cols-[200px_minmax(0,720px)_220px] lg:justify-between lg:gap-8",
          // 모바일 목차 막대(고정 48px) 자리를 미리 잡아 둔다.
          guide.headings.length > 0 && "pt-12 lg:pt-0",
        )}
      >
        <nav aria-label={`${groupLabel} 가이드 목록`} className="hidden text-body-sm lg:block">
          <div className="sticky top-[84px]">
            <p className="mb-2 font-semibold text-text-primary">{groupLabel} 가이드</p>
            <ol>
              {siblings.map((g) => {
                const current = g.slug === guide.slug;
                return (
                  <li key={g.slug}>
                    <Link
                      href={guidePath(g)}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center border-l py-2 pl-3 pr-2 leading-snug",
                        current
                          ? "border-l-2 border-accent bg-bg-surface font-semibold text-accent"
                          : "border-border-default text-text-secondary hover:text-text-primary",
                      )}
                    >
                      {g.title}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </nav>

        <article id={ARTICLE_ID} className="min-w-0">
          <Breadcrumb items={crumbs} />
          <h1 className="mt-4 text-h2 font-bold text-text-primary md:text-h1">{guide.title}</h1>
          <div className="mt-4">
            <GuideMeta
              tools={guide.tools}
              level={guide.level}
              lastVerified={guide.lastVerified}
              bookmark={{ id: guide.id, href: path, title: guide.title }}
            />
          </div>
          <p className="mt-5 text-body text-text-primary">{guide.description}</p>
          <div className="mt-6">
            <AudienceBox who={guide.audience.who} prepare={guide.audience.prepare} time={guide.audience.time} />
          </div>

          <div className="mt-8">
            <Body />
          </div>

          <aside
            aria-label="정보 확인"
            className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-card border border-border-default bg-bg-surface px-5 py-4"
          >
            <div>
              <p className="text-body-sm font-semibold text-text-primary">
                마지막 확인{" "}
                <time dateTime={guide.lastVerified} className="tabular-nums">
                  {formatDate(guide.lastVerified)}
                </time>
              </p>
              <p className="mt-1 text-caption text-text-secondary">
                AI 서비스는 자주 바뀌어요. 화면이 다르면 알려 주세요.
              </p>
            </div>
            <ErrorReportButton guideId={guide.id} guideTitle={guide.title} path={path} lastVerified={guide.lastVerified} />
          </aside>

          <RelatedLinks previous={previous} next={next} related={buildRelated(guide)} />
        </article>

        <aside aria-label="목차와 광고" className="hidden lg:block">
          <GuideToc headings={guide.headings} articleId={ARTICLE_ID} />
          <AdSlot size="sidebar" className="mt-8" />
        </aside>
      </div>
    </Container>
  );
}
