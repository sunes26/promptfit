import type { Metadata } from "next";
import { Search } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { PromptList } from "@/components/prompt/PromptList";
import { getPrompts } from "@/lib/content";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const DESCRIPTION =
  "빈칸만 채워서 붙여 넣으면 되는 프롬프트 템플릿 모음. 회의록 정리, 메일 쓰기, 엑셀 수식처럼 업무에서 바로 써요.";

export const metadata: Metadata = {
  title: "프롬프트 템플릿",
  description: DESCRIPTION,
  alternates: { canonical: "/prompts" },
  ...pageOpenGraph({ path: "/prompts", title: "프롬프트 템플릿", description: DESCRIPTION }),
};

export default function PromptsPage() {
  const prompts = getPrompts();
  return (
    <div className="pb-12 pt-5 md:pb-[72px]">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "프롬프트 템플릿", path: "/prompts" },
        ])}
      />
      <Container>
        <header className="max-w-[700px]">
          <p className="text-caption font-bold text-teal-strong">프롬프트 템플릿</p>
          <h1 className="mt-3 text-h1 font-bold text-text-primary">복사해서 바로 쓰는 프롬프트</h1>
          <p className="mt-3 text-body text-text-secondary">
            [빈칸]만 내 상황으로 채우면 완성돼요. 상황에 맞는 템플릿을 골라 쓰던 AI에 붙여 넣으세요.
          </p>
        </header>
        <form action="/search" role="search" className="mt-7">
          <label htmlFor="prompt-q" className="sr-only">
            템플릿 찾기
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              strokeWidth={1.75}
              className="pointer-events-none absolute left-[22px] top-1/2 size-5 -translate-y-1/2 text-text-tertiary"
            />
            <input
              id="prompt-q"
              name="q"
              type="search"
              placeholder="무엇을 쓰고 싶으세요? 예) 사과 메일"
              className="min-h-[54px] w-full appearance-none rounded-card border border-border-input bg-bg-card pl-[54px] pr-5 text-body-sm text-text-primary placeholder:text-text-placeholder focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
        </form>
        <div className="mt-5">
          <PromptList prompts={prompts} />
        </div>
      </Container>
    </div>
  );
}
