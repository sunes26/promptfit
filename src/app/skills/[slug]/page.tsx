import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogItemPage, SKILL_KIND, catalogItemMetadata } from "@/components/catalog/CatalogItemPage";
import { getSkillItem, getSkillItems } from "@/lib/catalog";

interface PageProps {
  params: Promise<{ slug: string }>;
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

export function generateStaticParams(): { slug: string }[] {
  return getSkillItems().map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = getSkillItem(slug);
  if (!item) notFound();
  return catalogItemMetadata(SKILL_KIND, item);
}

export default async function SkillPage({ params }: PageProps) {
  const { slug } = await params;
  const item = getSkillItem(slug);
  if (!item) notFound();
  return <CatalogItemPage kind={SKILL_KIND} item={item} />;
}
