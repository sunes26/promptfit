import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { toLevel } from "@/components/guide/GuideMeta";
import { GuideStepList, type GuideStepItem } from "@/components/guide/GuideStepList";
import { GUIDE_GROUP_IMAGE, isPhoto } from "@/components/guide/guide-visuals";
import { cn } from "@/components/ui/cn";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getGuides } from "@/lib/content";
import {
  GUIDE_GROUPS,
  GUIDE_GROUP_DESCRIPTION,
  GUIDE_GROUP_LABEL,
  guideGroupPath,
  isGuideGroup,
  type GuideGroupId,
} from "@/lib/content/guide-groups";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";

interface GroupPageProps {
  params: Promise<{ tool: string }>;
}

/** 가이드가 1편 이상 있는 묶음만 페이지를 만든다. */
export function generateStaticParams(): { tool: GuideGroupId }[] {
  const groups = new Set(getGuides().map((g) => g.group));
  return GUIDE_GROUPS.filter((g) => groups.has(g)).map((tool) => ({ tool }));
}

interface GuideGroup {
  id: GuideGroupId;
  description: string;
  items: readonly GuideStepItem[];
}

function resolve(param: string): GuideGroup | undefined {
  if (!isGuideGroup(param)) return undefined;
  const items = getGuides(param).map((g) => ({
    slug: g.slug,
    title: g.title,
    description: g.description,
    level: toLevel(g.level),
    lastVerified: g.lastVerified,
    time: g.audience.time,
  }));
  if (items.length === 0) return undefined;
  return { id: param, description: GUIDE_GROUP_DESCRIPTION[param], items };
}

function describe(group: GuideGroup): string {
  return `${GUIDE_GROUP_LABEL[group.id]} 가이드 ${group.items.length}편. ${group.description} 확인한 날짜를 함께 적어요.`;
}

export async function generateMetadata({ params }: GroupPageProps): Promise<Metadata> {
  const group = resolve((await params).tool);
  if (!group) return {};
  const title = `${GUIDE_GROUP_LABEL[group.id]} 가이드`;
  const description = describe(group);
  const path = guideGroupPath(group.id);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", title, description, url: path, siteName: SITE.name },
  };
}

export default async function GuideGroupPage({ params }: GroupPageProps) {
  const group = resolve((await params).tool);
  if (!group) notFound();
  const label = GUIDE_GROUP_LABEL[group.id];
  const path = guideGroupPath(group.id);

  return (
    <Container className="pb-14 pt-4 md:pb-[72px] md:pt-5">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "AI 도구 가이드", path: "/guides" },
          { name: label, path },
        ])}
      />
      <Breadcrumb items={[{ label: "홈", href: "/" }, { label: "AI 도구 가이드", href: "/guides" }, { label }]} />
      <header className="mt-2 grid items-center gap-6 pb-8 md:mt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)] md:gap-10 md:pb-10">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold leading-[1.3] tracking-[-0.03em] text-text-primary md:text-h1">
            {label} 가이드
          </h1>
          <p className="mt-3 max-w-[560px] text-body-sm text-text-secondary md:mt-3.5 md:text-body">{describe(group)}</p>
          <p className="mt-4 text-body-sm">
            <Link href="/guides" className="link">
              다른 가이드도 보기
            </Link>
          </p>
        </div>
        <GroupVisual id={group.id} />
      </header>
      <GuideStepList group={group.id} items={group.items} />
    </Container>
  );
}

/** 시안 33:134: 380×230 둥근 사진. 모바일에서는 낮게 줄인다. */
function GroupVisual({ id }: { id: GuideGroupId }) {
  const image = GUIDE_GROUP_IMAGE[id];
  const photo = isPhoto(id);
  return (
    <div
      className={cn(
        "relative h-[180px] overflow-hidden rounded-chat md:h-[230px] md:rounded-[22px]",
        !photo && "bg-bg-surface",
      )}
    >
      <Image
        src={image.src}
        alt=""
        fill
        sizes="(min-width: 768px) 380px, 100vw"
        fetchPriority="high"
        className={photo ? "object-cover" : "object-contain p-4"}
      />
    </div>
  );
}
