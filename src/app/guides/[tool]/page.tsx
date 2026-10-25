import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { GuideList, type GuideGroup } from "@/components/guide/GuideList";
import { TOOL_DESCRIPTION, TOOL_LABEL, toLevel } from "@/components/guide/GuideMeta";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getGuides, type Tool } from "@/lib/content";
import { TOOLS } from "@/lib/content/schema";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";

interface ToolPageProps {
  params: Promise<{ tool: string }>;
}

function isTool(value: string): value is Tool {
  return (TOOLS as readonly string[]).includes(value);
}

/** 가이드가 1편 이상 있는 도구만 페이지를 만든다. */
export function generateStaticParams(): { tool: Tool }[] {
  const tools = new Set(getGuides().map((g) => g.tool));
  return TOOLS.filter((t) => tools.has(t)).map((tool) => ({ tool }));
}

function resolve(tool: string): { tool: Tool; group: GuideGroup } | undefined {
  if (!isTool(tool)) return undefined;
  const items = getGuides(tool).map((g) => ({
    slug: g.slug,
    title: g.title,
    level: toLevel(g.level),
    lastVerified: g.lastVerified,
  }));
  if (items.length === 0) return undefined;
  return { tool, group: { tool, description: TOOL_DESCRIPTION[tool], items } };
}

function describe(tool: Tool, count: number): string {
  return `${TOOL_LABEL[tool]} 사용법 가이드 ${count}편. ${TOOL_DESCRIPTION[tool]} 화면을 따라 하며 배우고, 확인한 날짜를 함께 적어요.`;
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const r = resolve((await params).tool);
  if (!r) return {};
  const title = `${TOOL_LABEL[r.tool]} 가이드`;
  const description = describe(r.tool, r.group.items.length);
  const path = `/guides/${r.tool}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", title, description, url: path, siteName: SITE.name },
  };
}

export default async function GuideToolPage({ params }: ToolPageProps) {
  const r = resolve((await params).tool);
  if (!r) notFound();
  const label = TOOL_LABEL[r.tool];
  const path = `/guides/${r.tool}`;

  return (
    <Container className="py-10 md:py-14">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "AI 도구 가이드", path: "/guides" },
          { name: label, path },
        ])}
      />
      <Breadcrumb items={[{ label: "홈", href: "/" }, { label: "AI 도구 가이드", href: "/guides" }, { label }]} />
      <div className="mt-4 max-w-prose">
        <h1 className="text-h1 font-bold text-text-primary">{label} 가이드</h1>
        <p className="mt-3 text-body-sm text-text-secondary">{describe(r.tool, r.group.items.length)}</p>
        <p className="mt-6 text-body-sm">
          <Link href="/guides" className="link">
            다른 도구 가이드도 보기
          </Link>
        </p>
      </div>
      <div className="mt-8">
        <GuideList groups={[r.group]} />
      </div>
    </Container>
  );
}
