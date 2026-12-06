"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Container } from "@/components/layout/Container";
import { Chip } from "@/components/ui/Chip";
import { promptImage } from "./prompt-images";

export interface LibraryPrompt {
  slug: string;
  title: string;
  description: string;
  category: string;
  blankCount: number;
}

interface Props {
  prompts: readonly LibraryPrompt[];
}

const ALL = "전체";
const VISIBLE = 3;

function uniqueCategories(prompts: readonly LibraryPrompt[]): string[] {
  return [...new Set(prompts.map((p) => p.category))];
}

function PromptCard({ prompt, eager }: { prompt: LibraryPrompt; eager: boolean }) {
  const img = promptImage(prompt.slug);
  return (
    <Link href={`/prompts/${prompt.slug}`} className="group block">
      <span className="relative block h-[200px] overflow-hidden rounded-[16px] bg-bg-surface sm:h-[236px]">
        <Image
          src={img.src}
          alt=""
          fill
          sizes="(min-width: 1280px) 416px, (min-width: 768px) 33vw, 100vw"
          loading={eager ? "eager" : "lazy"}
          className="object-cover"
        />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[110px] bg-gradient-to-b from-transparent to-black/50" />
        <span className="absolute left-4 top-4 rounded-full bg-bg-card px-[11px] py-1.5 text-[11px] font-bold leading-none text-text-primary">
          템플릿
        </span>
        {prompt.blankCount > 0 ? (
          <span className="absolute bottom-4 right-4 rounded-full bg-black/55 px-[11px] py-1.5 text-[11px] font-bold leading-none text-text-inverse">
            빈칸 {prompt.blankCount}개
          </span>
        ) : null}
      </span>
      <div className="mt-3.5 flex flex-wrap items-baseline gap-x-2">
        <h3 className="text-[19px] font-bold leading-[1.2] text-text-primary group-hover:text-accent-strong">
          {prompt.title}
        </h3>
        <span className="text-label text-text-tertiary">{prompt.category}</span>
      </div>
      <p className="mt-2 text-[14px] leading-[1.65] text-text-secondary">{prompt.description}</p>
    </Link>
  );
}

/** 29:217 프롬프트 라이브러리: 분류 칩으로 고르면 그 분류의 템플릿 3개를 보여 준다. */
export function PromptLibrary({ prompts }: Props) {
  const [category, setCategory] = useState<string>(ALL);
  const categories = useMemo(() => [ALL, ...uniqueCategories(prompts)], [prompts]);
  const visible = useMemo(
    () => (category === ALL ? prompts : prompts.filter((p) => p.category === category)).slice(0, VISIBLE),
    [prompts, category],
  );

  return (
    <section aria-labelledby="library-title" className="py-14 md:pb-16 md:pt-[72px]">
      <Container>
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold leading-none text-teal-strong">프롬프트 라이브러리</p>
            <h2 id="library-title" className="mt-2 text-[26px] font-bold leading-[1.3] tracking-[-0.03em] md:text-h2">
              이런 상황에서 바로 쓰는 프롬프트
            </h2>
          </div>
          <Link
            href="/prompts"
            aria-label="템플릿 전체 보기"
            className="grid size-12 shrink-0 place-items-center rounded-full border border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface"
          >
            <ArrowRight aria-hidden="true" strokeWidth={2} className="size-5" />
          </Link>
        </div>

        <div role="group" aria-label="분류" className="-mx-5 -mb-1 mt-6 flex gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          {categories.map((c) => (
            <Chip key={c} selected={c === category} onClick={() => setCategory(c)} className="shrink-0">
              {c}
            </Chip>
          ))}
        </div>

        <ul aria-label="프롬프트 목록" className="mt-7 grid gap-8 md:grid-cols-3 md:gap-6">
          {visible.map((p, i) => (
            <li key={p.slug}>
              <PromptCard prompt={p} eager={i === 0} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
