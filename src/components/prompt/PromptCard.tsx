"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/components/ui/cn";
import type { PromptEntry } from "@/lib/content";
import { fillTemplate } from "./fillTemplate";
import { PromptCopyButton } from "./PromptCopyButton";
import { ToolOpenLink } from "./ToolOpenLink";

/** 목록 화면이 쓰는 템플릿 정보(서버에서 클라이언트로 넘기는 최소 값). */
export type PromptItem = Pick<
  PromptEntry,
  "id" | "slug" | "title" | "description" | "category" | "tools" | "template" | "variables"
>;

export interface PromptCardProps {
  prompt: PromptItem;
  /** 카드를 눌렀을 때 서랍으로 열기(없으면 제목 링크로 상세 페이지로 이동) */
  onOpen?: (slug: string) => void;
  /** 서랍이 이 템플릿을 보여 주는 중이면 테두리를 강조한다 */
  selected?: boolean;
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

/** 분류 배지 + 빈칸 개수 배지. 카드·목록 줄이 같이 쓴다. */
export function PromptBadges({ prompt }: { prompt: PromptItem }) {
  const blanks = prompt.variables.length;
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge variant="success">{prompt.category}</Badge>
      {blanks > 0 ? <Badge variant="neutral">빈칸 {blanks}개</Badge> : null}
    </div>
  );
}

/** 템플릿 카드(4안 33:331, 그림 없음): 분류·빈칸 배지와 저장, 제목·설명, 도구 열기 링크와 복사. */
export function PromptCard({ prompt, onOpen, selected = false }: PromptCardProps) {
  const href = `/prompts/${prompt.slug}`;
  const blankText = fillTemplate(prompt.template, {}, prompt.variables);
  return (
    <article
      data-prompt-card=""
      className={cn(
        "@container relative flex h-full flex-col overflow-hidden rounded-panel border bg-bg-card shadow-card",
        selected ? "border-accent ring-1 ring-accent" : "border-border-default",
      )}
    >
      <div className="flex flex-1 flex-col gap-2.5 px-[22px] pb-4 pt-5">
        <div className="flex items-start justify-between gap-2">
          <PromptBadges prompt={prompt} />
          <div className="relative z-10 -mr-2 -mt-2 shrink-0">
            <BookmarkButton type="prompt" id={prompt.id} href={href} title={prompt.title} iconOnly />
          </div>
        </div>
        <h3 className="text-h3 font-bold text-text-primary">
          <Link
            href={href}
            prefetch={false}
            onClick={(e) => openOnPlainClick(e, prompt.slug, onOpen)}
            className={cn(
              "hover:text-accent-strong hover:underline",
              onOpen && "after:absolute after:inset-0 after:rounded-panel",
            )}
          >
            {prompt.title}
          </Link>
        </h3>
        <p className="line-clamp-2 flex-1 text-caption text-text-secondary">{prompt.description}</p>
        {/* 도구 태그는 늘 한 줄. 카드가 좁으면(24rem 미만) 복사 버튼을 아래 줄로 내린다. */}
        <footer className="mt-2 flex flex-col items-end gap-2 @[24rem]:flex-row @[24rem]:justify-between">
          <ul className="relative z-10 flex min-w-0 flex-nowrap gap-1 self-start @[24rem]:self-end" aria-label="사용할 수 있는 도구">
            {prompt.tools.map((tool) => (
              <li key={tool} className="shrink-0 whitespace-nowrap">
                <ToolOpenLink tool={tool} text={blankText} size="tag" />
              </li>
            ))}
          </ul>
          <div className="relative z-10 shrink-0 whitespace-nowrap">
            <PromptCopyButton text={blankText} promptId={prompt.id} tool={prompt.tools[0] ?? "etc"} />
          </div>
        </footer>
      </div>
    </article>
  );
}
