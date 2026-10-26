import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { GuideList, type GuideGroup } from "@/components/guide/GuideList";
import { toLevel } from "@/components/guide/GuideMeta";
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
      })),
  })).filter((group) => group.items.length > 0);
}

export default function GuidesPage() {
  const groups = buildGroups();
  const crumbs = [{ label: "홈", href: "/" }, { label: "AI 도구 가이드" }];

  return (
    <Container className="py-10 md:py-14">
      <JsonLd data={breadcrumbJsonLd([{ name: "홈", path: "/" }, { name: "AI 도구 가이드", path: "/guides" }])} />
      <Breadcrumb items={crumbs} />
      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
        <div className="min-w-0">
          <header className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px] md:items-start md:gap-10 lg:block">
            <div>
              <h1 className="text-h1 font-bold text-text-primary">AI 도구 가이드</h1>
              <p className="mt-3 max-w-prose text-body-sm text-text-secondary">{DESCRIPTION}</p>
            </div>
            <form action="/search" method="get" role="search" className="lg:hidden">
              <SearchBox id="guide-search-top" />
            </form>
          </header>
          <p className="mt-6 text-body-sm">
            <Link href="/courses/beginner" className="link">
              처음이면 초급 코스 1강부터
            </Link>
          </p>
          <div className="mt-8">
            <GuideList groups={groups} />
          </div>
          <p className="mt-8 text-body-sm text-text-secondary">
            찾는 도구가 없나요?{" "}
            <Link href="/courses#course-request" className="link">
              가이드 요청하기
            </Link>
          </p>
        </div>
        <aside aria-label="가이드 검색과 광고" className="hidden lg:block">
          <form action="/search" method="get" role="search">
            <SearchBox id="guide-search-side" />
          </form>
          <AdSlot size="sidebar" />
        </aside>
      </div>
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
          className="min-h-11 w-full appearance-none rounded-control border border-border-default bg-bg-surface pl-10 pr-3 text-body-sm text-text-primary placeholder:text-text-tertiary"
        />
      </div>
    </div>
  );
}
