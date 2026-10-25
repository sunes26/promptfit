import Link from "next/link";
import { CopyButton } from "@/components/content/CopyButton";
import { ToolTag } from "@/components/ui/Tag";
import type { PromptEntry } from "@/lib/content";
import { previewTemplate } from "./template";
import { TemplateText } from "./TemplateText";

const PREVIEW_LINES = 3;

export interface PromptCardProps {
  prompt: PromptEntry;
}

/** 템플릿 카드: 제목·분류, 원문 앞 3줄(빈칸은 형광펜), 도구 태그와 복사 버튼. */
export function PromptCard({ prompt }: PromptCardProps) {
  const preview = previewTemplate(prompt.template, PREVIEW_LINES);
  return (
    <article className="flex h-full flex-col rounded-card border border-border-default bg-bg-card px-4 pb-3 pt-4 hover:border-border-strong">
      <header className="flex items-start justify-between gap-3">
        <h3 className="text-body-sm font-semibold text-text-primary">
          <Link href={`/prompts/${prompt.slug}`} className="hover:text-accent hover:underline">
            {prompt.title}
          </Link>
        </h3>
        <p className="shrink-0 text-label text-text-secondary">{prompt.category}</p>
      </header>
      <p className="mt-3 flex-1 whitespace-pre-wrap text-body-sm leading-7 text-text-primary">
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
        <CopyButton text={prompt.template} tool={prompt.tools[0]} />
      </footer>
    </article>
  );
}
