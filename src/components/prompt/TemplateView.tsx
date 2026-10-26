import { NoAdsZone } from "@/components/ui/AdSlot";
import type { PromptEntry } from "@/lib/content";
import { TemplateFiller } from "./TemplateFiller";

export interface TemplateViewProps {
  prompt: PromptEntry;
}

/** 상세 페이지의 빈칸 입력 + 미리보기. 처음 HTML에는 [라벨] 형태의 원문이 그대로 들어 있다. */
export function TemplateView({ prompt }: TemplateViewProps) {
  return (
    <section aria-labelledby="template-h" className="mt-8">
      <h2 id="template-h" className="text-h4 font-semibold text-text-primary">
        빈칸 채우기
      </h2>
      <div className="mt-4">
        <NoAdsZone>
          <TemplateFiller
            promptId={prompt.id}
            template={prompt.template}
            variables={prompt.variables}
            tools={prompt.tools}
          />
        </NoAdsZone>
      </div>
    </section>
  );
}
