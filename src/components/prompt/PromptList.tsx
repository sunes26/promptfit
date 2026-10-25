import { SearchX } from "lucide-react";
import type { ReactNode } from "react";
import type { PromptEntry } from "@/lib/content";
import { EmptyState } from "@/components/ui/EmptyState";
import { PromptCard } from "./PromptCard";
import { PromptFilter } from "./PromptFilter";

export interface PromptListProps {
  prompts: readonly PromptEntry[];
  /** 분류 칩과 격자 사이에 넣을 내용 */
  between?: ReactNode;
}

/** 템플릿 카드 격자(2열). 분류 칩으로 거를 수 있다. */
export function PromptList({ prompts, between }: PromptListProps) {
  if (prompts.length === 0) {
    return <EmptyState icon={SearchX} title="아직 템플릿이 없어요" text="곧 새 템플릿을 채울게요." />;
  }
  const items = prompts.map((p) => ({ id: p.id, category: p.category, node: <PromptCard prompt={p} /> }));
  return <PromptFilter items={items} between={between} />;
}
