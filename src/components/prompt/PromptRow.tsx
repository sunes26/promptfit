"use client";

import Image from "next/image";
import Link from "next/link";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { cn } from "@/components/ui/cn";
import { categoryImage, isPhoto } from "./categoryImage";
import { fillTemplate } from "./fillTemplate";
import { openOnPlainClick, PromptBadges, type PromptItem } from "./PromptCard";
import { PromptCopyButton } from "./PromptCopyButton";
import { ToolOpenLink } from "./ToolOpenLink";
import { previewTemplate } from "./template";
import { TemplateText } from "./TemplateText";

export interface PromptRowProps {
  prompt: PromptItem;
  onOpen?: (slug: string) => void;
  selected?: boolean;
}

function RowThumb({ category }: { category: string }) {
  const image = categoryImage(category);
  const photo = isPhoto(image);
  return (
    <Image
      src={image.src}
      width={image.width}
      height={image.height}
      alt=""
      sizes="88px"
      className={cn(
        "hidden h-16 w-[88px] shrink-0 rounded-control sm:block",
        photo ? "object-cover" : "bg-bg-surface object-contain p-1",
      )}
    />
  );
}

/** 목록 보기의 한 줄(검색 결과 줄과 같은 모양): 작은 그림·제목·배지·한 줄 미리보기·도구·저장·복사. */
export function PromptRow({ prompt, onOpen, selected = false }: PromptRowProps) {
  const href = `/prompts/${prompt.slug}`;
  const blankText = fillTemplate(prompt.template, {}, prompt.variables);
  const first = previewTemplate(prompt.template, 1).text;
  return (
    <article
      data-prompt-card=""
      className={cn(
        "relative flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:gap-[18px]",
        selected && "bg-accent-weak",
      )}
    >
      <RowThumb category={prompt.category} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-h4 font-bold text-text-primary">
            <Link
              href={href}
              prefetch={false}
              onClick={(e) => openOnPlainClick(e, prompt.slug, onOpen)}
              className={cn(
                "inline-flex min-h-11 items-center hover:text-accent-strong hover:underline",
                onOpen && "after:absolute after:inset-0",
              )}
            >
              {prompt.title}
            </Link>
          </h3>
          <PromptBadges prompt={prompt} />
        </div>
        <p className="truncate text-body-sm text-text-secondary">
          <TemplateText template={first} variables={prompt.variables} />
        </p>
        <ul className="relative z-10 mt-2 flex flex-wrap gap-1.5" aria-label="사용할 수 있는 도구">
          {prompt.tools.map((tool) => (
            <li key={tool}>
              <ToolOpenLink tool={tool} text={blankText} size="tag" />
            </li>
          ))}
        </ul>
      </div>
      <div className="relative z-10 flex shrink-0 items-center gap-1.5">
        <BookmarkButton type="prompt" id={prompt.id} href={href} title={prompt.title} iconOnly />
        <PromptCopyButton text={blankText} promptId={prompt.id} tool={prompt.tools[0] ?? "etc"} />
      </div>
    </article>
  );
}
