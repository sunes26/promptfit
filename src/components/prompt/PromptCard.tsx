"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { ToolTag } from "@/components/ui/Tag";
import type { PromptEntry } from "@/lib/content";
import { fillTemplate } from "./fillTemplate";
import { PromptCopyButton } from "./PromptCopyButton";
import { previewTemplate } from "./template";
import { TemplateText } from "./TemplateText";

const PREVIEW_LINES = 3;

/** 목록 화면이 쓰는 템플릿 정보(서버에서 클라이언트로 넘기는 최소 값). */
export type PromptItem = Pick<
  PromptEntry,
  "id" | "slug" | "title" | "description" | "category" | "tools" | "template" | "variables"
>;

export interface PromptCardProps {
  prompt: PromptItem;
  /** 제목을 눌렀을 때 서랍으로 열기(없으면 상세 페이지로 이동) */
  onOpen?: (slug: string) => void;
}

/** 새 탭·Ctrl/Cmd 클릭은 브라우저 기본 동작에 맡기고, 일반 클릭만 가로챈다. */
export function openOnPlainClick(
  event: MouseEvent<HTMLAnchorElement>,
  slug: string,
  onOpen?: (slug: string) => void,
): void {
  if (!onOpen || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onOpen(slug);
}

/** 템플릿 카드: 제목·분류, 원문 앞 3줄(빈칸은 형광펜), 도구 태그와 복사 버튼. */
export function PromptCard({ prompt, onOpen }: PromptCardProps) {
  const preview = previewTemplate(prompt.template, PREVIEW_LINES);
  const href = `/prompts/${prompt.slug}`;
  return (
    <article className="flex h-full flex-col rounded-card border border-border-default bg-bg-card px-4 pb-3 pt-4 hover:border-border-strong">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-label text-text-secondary">{prompt.category}</p>
          <h3 className="text-body-sm font-semibold text-text-primary">
            <Link
              href={href}
              prefetch={false}
              onClick={(e) => openOnPlainClick(e, prompt.slug, onOpen)}
              className="inline-flex min-h-11 items-center hover:text-accent hover:underline"
            >
              {prompt.title}
            </Link>
          </h3>
        </div>
        <BookmarkButton type="prompt" id={prompt.id} href={href} title={prompt.title} size="sm" />
      </header>
      <p className="mt-1 flex-1 whitespace-pre-wrap text-body-sm leading-7 text-text-primary">
        <TemplateText template={preview.text} variables={prompt.variables} />
        {preview.truncated ? <span className="text-text-tertiary"> …</span> : null}
      </p>
      <footer className="mt-3 flex items-end justify-between gap-2">
        <ul className="flex min-w-0 flex-wrap gap-1.5" aria-label="사용할 수 있는 도구">
          {prompt.tools.map((tool) => (
            <li key={tool}>
              <ToolTag tool={tool} />
            </li>
          ))}
        </ul>
        <PromptCopyButton
          text={fillTemplate(prompt.template, {}, prompt.variables)}
          promptId={prompt.id}
          tool={prompt.tools[0] ?? "etc"}
        />
      </footer>
    </article>
  );
}
