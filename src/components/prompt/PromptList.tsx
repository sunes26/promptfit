import { SearchX } from "lucide-react";
import type { PromptEntry } from "@/lib/content";
import { EmptyState } from "@/components/ui/EmptyState";
import type { PromptItem } from "./PromptCard";
import { PromptFilter } from "./PromptFilter";
import { VIEW_BOOT_SCRIPT } from "./promptBrowserStore";

export interface PromptListProps {
  prompts: readonly PromptEntry[];
}

/** 서버에서 필요한 값만 추려 클라이언트 필터 화면에 넘긴다. */
export function PromptList({ prompts }: PromptListProps) {
  if (prompts.length === 0) {
    return <EmptyState icon={SearchX} title="아직 템플릿이 없어요" text="곧 새 템플릿을 채울게요." />;
  }
  const items: PromptItem[] = prompts.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    category: p.category,
    tools: p.tools,
    template: p.template,
    variables: p.variables,
  }));
  // 첫 그림부터 저장된 보기 방식(카드/목록)으로 보이게 하는 작은 인라인 스크립트. 하이드레이션 전에 실행된다.
  return (
    <div data-prompt-root="" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: VIEW_BOOT_SCRIPT }} />
      <PromptFilter prompts={items} />
    </div>
  );
}
