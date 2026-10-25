import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { PromptList } from "@/components/prompt/PromptList";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getPrompts } from "@/lib/content";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";

const DESCRIPTION =
  "빈칸만 채워서 붙여 넣으면 되는 프롬프트 템플릿 모음. 회의록 정리, 메일 쓰기, 엑셀 수식처럼 업무에서 바로 써요.";

export const metadata: Metadata = {
  title: "프롬프트 템플릿",
  description: DESCRIPTION,
  alternates: { canonical: "/prompts" },
  openGraph: { type: "website", title: "프롬프트 템플릿", description: DESCRIPTION, url: "/prompts" },
};

export default function PromptsPage() {
  const prompts = getPrompts();
  return (
    <div className="py-8 md:py-12">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "프롬프트 템플릿", path: "/prompts" },
        ])}
      />
      <Container>
        <Breadcrumb items={[{ label: "홈", href: "/" }, { label: "프롬프트 템플릿" }]} />
        <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-prose">
            <h1 className="text-h1 font-bold text-text-primary">
              프롬프트 템플릿
              <span className="ml-3 align-middle text-body font-normal text-text-secondary">{prompts.length}개</span>
            </h1>
            <p className="mt-3 text-body text-text-secondary">
              노란 [빈칸]만 내 상황으로 바꾸면 바로 쓸 수 있어요. 복사해서 쓰던 AI에 붙여 넣으세요.
            </p>
          </div>
          <form action="/search" role="search" className="w-full md:w-80">
            <label htmlFor="prompt-q" className="mb-1.5 block text-caption font-semibold text-text-primary">
              템플릿 찾기
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                strokeWidth={1.75}
                className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-text-secondary"
              />
              <input
                id="prompt-q"
                name="q"
                type="search"
                placeholder="예: 거절 메일"
                className="min-h-11 w-full appearance-none rounded-control border border-border-default bg-bg-surface pl-10 pr-3 text-body-sm text-text-primary placeholder:text-text-tertiary"
              />
            </div>
          </form>
        </div>
        <div className="mt-6">
          <PromptList
            prompts={prompts}
            between={
              <p className="mt-6 border-t border-border-default pt-5 text-body-sm text-text-secondary">
                [복사]를 눌러 AI 입력창에 붙여 넣고, 노란 빈칸만 내 내용으로 바꿔 보내면 돼요.
              </p>
            }
          />
        </div>
        <p className="mt-10 text-body-sm text-text-secondary">
          원하는 템플릿이 없나요?{" "}
          <Link href="/courses#course-request" className="link">
            만들어 줬으면 하는 내용 알려 주기
          </Link>
        </p>
      </Container>
    </div>
  );
}
