"use client";

import Link from "next/link";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { cn } from "@/components/ui/cn";
import { fillTemplate } from "./fillTemplate";
import { openOnPlainClick, type PromptItem } from "./PromptCard";
import { PromptCopyButton } from "./PromptCopyButton";
import { ToolOpenLink } from "./ToolOpenLink";
import { previewTemplate } from "./template";
import { TemplateText } from "./TemplateText";

export interface PromptRowProps {
  prompt: PromptItem;
  onOpen?: (slug: string) => void;
  selected?: boolean;
}

/** 목록 보기의 한 줄: 제목·분류·도구 태그·한 줄 미리보기·복사. */
export function PromptRow({ prompt, onOpen, selected = false }: PromptRowProps) {
  const href = `/prompts/${prompt.slug}`;
  const blankText = fillTemplate(prompt.template, {}, prompt.variables);
  const first = previewTemplate(prompt.template, 1).text;
  return (
    <article
      data-prompt-card=""
      className={cn(
        "relative flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:gap-4",
        selected ? "bg-accent-weak" : "hover:bg-bg-surface",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-body-sm font-semibold text-text-primary">
            <Link
              href={href}
              prefetch={false}
              onClick={(e) => openOnPlainClick(e, prompt.slug, onOpen)}
              className={cn(
                "inline-flex min-h-11 items-center hover:text-accent hover:underline",
                onOpen && "after:absolute after:inset-0",
              )}
            >
              {prompt.title}
            </Link>
          </h3>
          <span className="text-label text-text-secondary">{prompt.category}</span>
          <ul className="relative z-10 flex w-full flex-wrap gap-1.5 md:w-auto" aria-label="사용할 수 있는 도구">
            {prompt.tools.map((tool) => (
              <li key={tool}>
                <ToolOpenLink tool={tool} text={blankText} size="tag" />
              </li>
            ))}
          </ul>
        </div>
        <p className="truncate text-body-sm text-text-secondary">
          <TemplateText template={first} variables={prompt.variables} />
        </p>
      </div>
      <div className="relative z-10 flex shrink-0 items-center gap-1">
        <BookmarkButton type="prompt" id={prompt.id} href={href} title={prompt.title} size="sm" />
        <PromptCopyButton text={blankText} promptId={prompt.id} tool={prompt.tools[0] ?? "etc"} />
      </div>
    </article>
  );
}
