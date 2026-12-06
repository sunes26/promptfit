"use client";

import { ArrowUpRight } from "lucide-react";
import type { MouseEvent } from "react";
import { copyText } from "@/components/content/copy-text";
import { buildOpenTarget, TOOL_DOT, TOOL_LABEL, type PromptTool } from "@/components/content/prompt-links";
import { cn } from "@/components/ui/cn";
import { ToolTag } from "@/components/ui/Tag";
import { ToolMark } from "@/components/ui/ToolLogo";
import { track } from "@/lib/analytics";

export interface ToolOpenLinkProps {
  tool: PromptTool;
  /** AI 입력칸에 채울 글 */
  text: string;
  /** chip: 미리보기 아래 둥근 버튼, tag: 카드의 작은 도구 태그, button: 상세의 테두리 버튼(높이 44) */
  size?: "chip" | "tag" | "button";
  /** 미리 정한 열기 주소(있으면 이 주소로 바로 연다) */
  openUrl?: string;
  className?: string;
}

const SIZE: Record<NonNullable<ToolOpenLinkProps["size"]>, string> = {
  chip: "min-h-9 gap-1.5 rounded-full pl-2.5 pr-2 text-body-sm text-text-primary",
  button: "min-h-11 gap-1.5 rounded-control px-4 text-body-sm text-text-primary",
  // 보이는 크기는 28px 그대로 두고, 위아래 8px씩 투명한 ::before로 누르는 영역을 44px까지 넓힌다.
  // 카드 한 줄에 세 개가 들어가도록 ↗ 없이 좁게 둔다(새 창 안내는 aria-label·title에 있다).
  tag: "relative min-h-7 gap-1 rounded-control px-1.5 py-1 text-label text-text-secondary before:absolute before:inset-x-0 before:-inset-y-2 hover:text-text-primary",
};

/** 도구 이름 + ↗ 링크. 누르면 그 AI가 새 창으로 열리고 입력칸에 글이 채워진다(못 채우면 복사 후 열기). */
export function ToolOpenLink({ tool, text, size = "chip", openUrl, className }: ToolOpenLinkProps) {
  const target = buildOpenTarget(tool, text, openUrl);
  if (!target.url) return <ToolTag tool={tool} className={className} />;
  const name = TOOL_LABEL[tool];

  const onClick = async (event: MouseEvent<HTMLAnchorElement>): Promise<void> => {
    track("open_in_tool", { tool });
    if (!target.copyFirst || !target.url) return;
    event.preventDefault();
    await copyText(text);
    window.open(target.url, "_blank", "noopener,noreferrer");
  };

  return (
    <a
      href={target.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      aria-label={`${name}에서 열기 ${target.copyFirst ? "(복사한 뒤 새 창)" : "(새 창)"}`}
      title={target.copyFirst ? "복사한 뒤 열어요. 입력칸에 붙여 넣으세요." : `${name}에서 열기`}
      className={cn(
        "inline-flex items-center border border-border-default bg-bg-card font-medium hover:border-border-strong",
        SIZE[size],
        className,
      )}
    >
      <ToolMark tool={tool} dotClass={TOOL_DOT[tool]} className={size === "tag" ? "size-3.5" : "size-4"} />
      {name}
      {size === "tag" ? null : (
        <ArrowUpRight aria-hidden="true" size={14} strokeWidth={2} className="text-text-tertiary" />
      )}
    </a>
  );
}
