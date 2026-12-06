import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { GuideList, type GuideGroup } from "@/components/guide/GuideList";
import { toLevel } from "@/components/guide/GuideMeta";
import { GuideToolCards } from "@/components/guide/GuideToolCards";
import { GUIDE_GROUPS, GUIDE_GROUP_DESCRIPTION } from "@/lib/content/guide-groups";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getGuides } from "@/lib/content";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";

const DESCRIPTION =
  "가입부터 실무 기능까지, 화면을 따라 하며 배우는 AI 도구 설명서예요. 서비스 화면이 바뀌면 다시 확인하고 확인한 날짜를 적어요.";

export const metadata: Metadata = {
  title: "AI 도구 가이드",
  description: DESCRIPTION,
  alternates: { canonical: "/guides" },
  openGraph: { type: "website", title: "AI 도구 가이드", description: DESCRIPTION, url: "/guides", siteName: SITE.name },
};

function buildGroups(): GuideGroup[] {
  const guides = getGuides();
  return GUIDE_GROUPS.map((id) => ({
    id,
    description: GUIDE_GROUP_DESCRIPTION[id],
    items: guides
      .filter((g) => g.group === id)
      .map((g) => ({
        slug: g.slug,
        title: g.title,
        level: toLevel(g.level),
        lastVerified: g.lastVerified,
        time: g.audience.time,
      })),
  })).filter((group) => group.items.length > 0);
}

export default function GuidesPage() {
  const groups = buildGroups();
  const crumbs = [{ label: "홈", href: "/" }, { label: "AI 도구 가이드" }];

  return (
    <Container className="pb-14 pt-4 md:pb-[72px] md:pt-5">
      <JsonLd data={breadcrumbJsonLd([{ name: "홈", path: "/" }, { name: "AI 도구 가이드", path: "/guides" }])} />
      <Breadcrumb items={crumbs} />
      <header className="mt-2 grid gap-5 md:mt-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end lg:gap-10">
        <div>
          <p className="text-caption font-bold leading-none text-teal-strong">가이드</p>
          <h1 className="mt-2 text-[26px] font-bold leading-[1.3] tracking-[-0.03em] text-text-primary md:mt-3 md:text-h1">
            AI 도구, 처음 쓰는 법부터
          </h1>
          <p className="mt-3 max-w-[700px] text-body-sm text-text-secondary md:text-body">{DESCRIPTION}</p>
        </div>
        <form action="/search" method="get" role="search">
          <SearchBox id="guide-search" />
        </form>
      </header>

      <section aria-labelledby="guide-tools-heading" className="mt-6 md:mt-8">
        <h2 id="guide-tools-heading" className="sr-only">
          도구별 가이드
        </h2>
        <GuideToolCards groups={groups.map((g) => ({ id: g.id, count: g.items.length }))} />
      </section>

      <p className="mt-6 text-body-sm md:mt-8">
        <Link href="/courses/beginner" className="link">
          처음이면 초급 코스 1강부터
        </Link>
      </p>

      <section aria-labelledby="guide-all-heading" className="mt-10 md:mt-12">
        <h2
          id="guide-all-heading"
          className="mb-4 text-[18px] font-bold tracking-[-0.02em] text-text-primary md:mb-[18px] md:text-[24px]"
        >
          모든 가이드
        </h2>
        <GuideList groups={groups} />
      </section>

      <p className="mt-8 text-body-sm text-text-secondary">
        찾는 도구가 없나요?{" "}
        <Link href="/courses#course-request" className="link">
          가이드 요청하기
        </Link>
      </p>
      <AdSlot size="leaderboard" className="mt-10" />
    </Container>
  );
}

function SearchBox({ id }: { id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-caption font-semibold text-text-primary">
        가이드 찾기
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          strokeWidth={1.75}
          className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-text-secondary"
        />
        <input
          id={id}
          type="search"
          name="q"
          placeholder="가이드 제목이나 기능 이름"
          className="min-h-11 w-full appearance-none rounded-control border border-border-strong bg-bg-card pl-10 pr-3 text-body-sm text-text-primary placeholder:text-text-tertiary"
        />
      </div>
    </div>
  );
}
