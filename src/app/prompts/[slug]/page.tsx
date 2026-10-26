import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { Container } from "@/components/layout/Container";
import { TemplateView } from "@/components/prompt/TemplateView";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { ToolTag } from "@/components/ui/Tag";
import { getPrompt, getPrompts } from "@/lib/content";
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

export default async function PromptPage({ params }: PageProps) {
  const { slug } = await params;
  const prompt = getPrompt(slug);
  if (!prompt) notFound();
  const Body = await loadMdx(prompt.rel);
  const path = `/prompts/${prompt.slug}`;
  return (
    <div className="py-8 md:py-12">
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
        <article className="max-w-prose">
          <Breadcrumb
            items={[
              { label: "홈", href: "/" },
              { label: "프롬프트 템플릿", href: "/prompts" },
              { label: prompt.title },
            ]}
          />
          <header className="mt-4">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-h1 font-bold text-text-primary">{prompt.title}</h1>
              <BookmarkButton type="prompt" id={prompt.id} href={path} title={prompt.title} size="md" />
            </div>
            <p className="mt-3 text-body text-text-secondary">{prompt.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="text-label font-medium text-text-secondary">{prompt.category}</span>
              <ul className="flex flex-wrap gap-2" aria-label="사용할 수 있는 도구">
                {prompt.tools.map((tool) => (
                  <li key={tool}>
                    <ToolTag tool={tool} />
                  </li>
                ))}
              </ul>
              <p className="text-caption text-text-secondary">
                마지막 확인 <time dateTime={prompt.lastVerified}>{prompt.lastVerified.replaceAll("-", ".")}</time>
              </p>
            </div>
          </header>
          <TemplateView prompt={prompt} />
          <div className="mt-10">
            <Body />
          </div>
        </article>
      </Container>
    </div>
  );
}
