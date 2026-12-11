"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { TemplateSaveButton } from "@/components/vault/TemplateSaveButton";
import { Drawer } from "@/components/ui/Drawer";
import { ToolTag } from "@/components/ui/Tag";
import type { PromptItem } from "./PromptCard";
import { TemplateFiller } from "./TemplateFiller";

export interface PromptDrawerProps {
  /** 닫히는 동안에도 내용이 남도록 마지막으로 보여 준 템플릿을 넘긴다 */
  prompt: PromptItem | null;
  open: boolean;
  onClose: () => void;
}

/** 목록에서 연 템플릿 상세(오른쪽 서랍 560, 뒤 화면은 어둡게 하지 않음). 정식 주소는 /prompts/[slug]. */
export function PromptDrawer({ prompt, open, onClose }: PromptDrawerProps) {
  if (!prompt) return null;
  const href = `/prompts/${prompt.slug}`;
  return (
    <Drawer open={open} onClose={onClose} title={prompt.title} dim={false} keepOpenSelector="[data-prompt-card]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ul className="flex flex-wrap gap-1.5" aria-label="사용할 수 있는 도구">
          {prompt.tools.map((tool) => (
            <li key={tool}>
              <ToolTag tool={tool} />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <TemplateSaveButton
          promptId={prompt.id} slug={prompt.slug} title={prompt.title} template={prompt.template} variables={prompt.variables} surface="light"
          label="short"
        />
        <Link href={href} className="link inline-flex min-h-11 items-center gap-1 text-body-sm">
          새 페이지로 열기
          <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-3 text-body-sm text-text-secondary">{prompt.description}</p>
      <div className="mt-5">
        <TemplateFiller
          key={prompt.id}
          promptId={prompt.id}
          template={prompt.template}
          variables={prompt.variables}
          tools={prompt.tools}
        />
      </div>
    </Drawer>
  );
}
