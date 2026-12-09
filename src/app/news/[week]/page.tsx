import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WeekFeed } from "@/components/news/week/WeekFeed";
import { WeekHeader } from "@/components/news/week/WeekHeader";
import { NEWS_BASE_PATH, getAllWeeks, getWeek, newsItemPath, newsWeekPath } from "@/lib/news";
import { JsonLd, breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

interface WeekPageProps {
  params: Promise<{ week: string }>;
}

/**
 * 목록에 없는 주소도 완성된 결과(notFound 포함)를 기다렸다가 보낸다. 껍데기를 먼저 200으로 보내지 않아서 첫 요청부터 404가 된다.
 * 설명: node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/ensureStatic.md
 */
export const ensureStatic = "navigation";

/**
 * loading.tsx 없이 본문을 첫 HTML에 담는다. 주소 데이터 검증(instant-shell-url-data)은 "막혀도 되는 경로"로 끈다.
 * 설명: node_modules/next/dist/docs/messages/instant-shell-url-data.md
 */
export const instant = false;

export function generateStaticParams(): { week: string }[] {
  return getAllWeeks().map((w) => ({ week: w.slug }));
}

export async function generateMetadata({ params }: WeekPageProps): Promise<Metadata> {
  const { week: slug } = await params;
  const week = getWeek(slug);
  if (!week) notFound();
  const title = `${week.shortLabel} 전체소식 한눈에 보기`;
  const path = newsWeekPath(week.slug);
  return {
    title,
    description: week.description,
    alternates: { canonical: path },
    ...pageOpenGraph({ path, title, description: week.description }),
  };
}

export default async function NewsWeekPage({ params }: WeekPageProps) {
  const { week: slug } = await params;
  const week = getWeek(slug);
  if (!week) notFound();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "AI 최신소식", path: NEWS_BASE_PATH },
            { name: week.shortLabel, path: newsWeekPath(week.slug) },
          ]),
          itemListJsonLd(week.items.map((i) => ({ name: i.title, path: newsItemPath(week.slug, i.id) }))),
        ]}
      />
      <WeekHeader week={week} />
      <WeekFeed weekSlug={week.slug} items={week.items} />
    </>
  );
}
