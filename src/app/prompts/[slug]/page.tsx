import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { TemplateView } from "@/components/prompt/TemplateView";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getPrompt, getPrompts, type PromptEntry } from "@/lib/content";
import { loadMdx } from "@/lib/content/mdx";
import { JsonLd, articleJsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams(): { slug: string }[] {
  return getPrompts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const prompt = getPrompt(slug);
  if (!prompt) return {};
  const path = `/prompts/${prompt.slug}`;
  return {
    title: prompt.title,
    description: prompt.description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title: prompt.title,
      description: prompt.description,
      url: path,
      modifiedTime: prompt.lastVerified,
    },
  };
}

/** 왼쪽 열 머리말(4안 33:424): 분류 배지, 제목, 설명, 마지막 확인 날짜. */
function PromptIntro({ prompt }: { prompt: PromptEntry }) {
  return (
    <header className="flex flex-col gap-4 md:gap-5">
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="success">{prompt.category}</Badge>
        {prompt.variables.length > 0 ? <Badge variant="neutral">빈칸 {prompt.variables.length}개</Badge> : null}
      </div>
      <h1 className="text-h1 font-bold text-text-primary">{prompt.title}</h1>
      <div>
        <p className="text-body text-text-secondary">{prompt.description}</p>
        <p className="mt-2 text-caption text-text-secondary">
          빈칸을 채우면 <span className="lg:hidden">아래</span>
          <span className="hidden lg:inline">오른쪽</span> 프롬프트가 바로 바뀌어요. 마지막 확인{" "}
          <time dateTime={prompt.lastVerified}>{prompt.lastVerified.replaceAll("-", ".")}</time>
        </p>
      </div>
    </header>
  );
}

export default async function PromptPage({ params }: PageProps) {
  const { slug } = await params;
  const prompt = getPrompt(slug);
  if (!prompt) notFound();
  const Body = await loadMdx(prompt.rel);
  const path = `/prompts/${prompt.slug}`;
  return (
    <div className="pt-5 md:pb-16">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "프롬프트 템플릿", path: "/prompts" },
            { name: prompt.title, path },
          ]),
          articleJsonLd({
            title: prompt.title,
            description: prompt.description,
            path,
            dateModified: prompt.lastVerified,
            section: prompt.category,
            keywords: [prompt.category, ...prompt.tools],
          }),
        ]}
      />
      <Container>
        <Breadcrumb
          items={[
            { label: "홈", href: "/" },
            { label: "프롬프트 템플릿", href: "/prompts" },
            { label: prompt.title },
          ]}
        />
        <article className="mt-5">
          <TemplateView prompt={prompt} intro={<PromptIntro prompt={prompt} />}>
            <div className="mt-14 max-w-prose border-t border-border-default pt-10 md:mt-16">
              <Body />
            </div>
          </TemplateView>
        </article>
      </Container>
    </div>
  );
}
