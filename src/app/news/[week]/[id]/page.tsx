import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { AdjacentNewsCards } from "@/components/news/detail/AdjacentNewsCards";
import { DetailActions } from "@/components/news/detail/DetailActions";
import { KeyTakeawayBox } from "@/components/news/detail/KeyTakeawayBox";
import { NewsDetailBody } from "@/components/news/detail/NewsDetailBody";
import { NewsDetailHeader } from "@/components/news/detail/NewsDetailHeader";
import { NewsDetailTopBar } from "@/components/news/detail/NewsDetailTopBar";
import { parseCanonicalNewsId } from "@/components/news/detail/canonical-id";
import { NewsMediaView } from "@/components/news/media/NewsMediaView";
import {
  getAdjacentItems,
  getAllWeeks,
  getNewsItem,
  getWeek,
  NEWS_BASE_PATH,
  newsItemPath,
  newsWeekPath,
} from "@/lib/news";
import { JsonLd, articleJsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

interface PageProps {
  params: Promise<{ week: string; id: string }>;
}

/** 목록에 없는 주소는 완성된 404로 응답한다(skills/[slug]/page.tsx와 같은 설정). */
export const ensureStatic = "navigation";
export const instant = false;

export function generateStaticParams(): { week: string; id: string }[] {
  return getAllWeeks().flatMap((week) => week.items.map((item) => ({ week: week.slug, id: String(item.id) })));
}

function resolve(weekSlug: string, rawId: string) {
  const id = parseCanonicalNewsId(rawId);
  const week = getWeek(weekSlug);
  const item = id === undefined ? undefined : getNewsItem(weekSlug, id);
  return week && item ? { week, item } : undefined;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { week: weekSlug, id } = await params;
  const found = resolve(weekSlug, id);
  if (!found) notFound();
  const { week, item } = found;
  const path = newsItemPath(week.slug, item.id);
  return {
    title: item.title,
    description: item.subtitle,
    alternates: { canonical: path },
    ...pageOpenGraph({
      path,
      title: item.title,
      description: item.subtitle,
      type: "article",
      modifiedTime: week.publishedAt,
    }),
  };
}

export default async function NewsDetailPage({ params }: PageProps) {
  const { week: weekSlug, id } = await params;
  const found = resolve(weekSlug, id);
  if (!found) notFound();
  const { week, item } = found;
  const { prev, next } = getAdjacentItems(week, item.id);
  const path = newsItemPath(week.slug, item.id);

  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({
            title: item.title,
            description: item.subtitle,
            path,
            dateModified: week.publishedAt,
            datePublished: week.publishedAt,
            section: "최신 소식",
            basedOn: { url: item.sourceUrl, publisher: item.source },
          }),
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "AI 최신소식", path: NEWS_BASE_PATH },
            { name: week.shortLabel, path: newsWeekPath(week.slug) },
            { name: item.title, path },
          ]),
        ]}
      />
      <NewsDetailTopBar week={week} itemId={item.id} />
      <Container as="article" className="pb-12 pt-6 md:pb-16 md:pt-11">
        <div className="mx-auto flex max-w-[820px] flex-col md:gap-5">
          <NewsDetailHeader week={week} item={item} />
          <div className="mt-6 md:mt-0">
            <NewsMediaView media={item.media} size="hero" />
          </div>
          <div className="mt-5 md:mt-0">
            <KeyTakeawayBox bullets={item.bullets} />
          </div>
          <div className="mt-8 md:mt-0">
            <NewsDetailBody paragraphs={item.body} />
          </div>
          <div className="mt-8 md:mt-0">
            <DetailActions title={item.title} bullets={item.bullets} weeklyHref={newsWeekPath(week.slug)} />
          </div>
          <div className="mt-8 md:mt-0">
            <AdjacentNewsCards weekSlug={week.slug} prev={prev} next={next} />
          </div>
        </div>
      </Container>
    </>
  );
}
