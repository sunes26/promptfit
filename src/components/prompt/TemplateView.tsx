import { CopyButton } from "@/components/content/CopyButton";
import { NoAdsZone } from "@/components/ui/AdSlot";
import type { PromptEntry } from "@/lib/content";
import { TemplateText } from "./TemplateText";

export interface TemplateViewProps {
  prompt: PromptEntry;
}

/** 상세 페이지의 템플릿 카드와 빈칸 설명. 빈칸 입력은 P5에서 붙는다. */
export function TemplateView({ prompt }: TemplateViewProps) {
  return (
    <section aria-labelledby="template-h" className="mt-8">
      <h2 id="template-h" className="sr-only">
        프롬프트 원문
      </h2>
      <NoAdsZone>
        <div className="overflow-hidden rounded-chat border border-border-default bg-bg-card">
          <p className="whitespace-pre-wrap px-5 pb-4 pt-5 text-body leading-7 text-text-primary">
            <TemplateText template={prompt.template} variables={prompt.variables} />
          </p>
          <div className="flex items-center justify-end border-t border-border-default px-3 py-3">
            <CopyButton text={prompt.template} tool={prompt.tools[0]} />
          </div>
        </div>
      </NoAdsZone>
      {prompt.variables.length > 0 ? (
        <div className="mt-8">
          <h2 className="text-h4 font-semibold text-text-primary">채울 빈칸</h2>
          <dl className="mt-3 divide-y divide-border-default rounded-card border border-border-default">
            {prompt.variables.map((v) => (
              <div key={v.key} className="grid gap-1 px-4 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="text-body-sm font-semibold text-text-primary">
                  <mark className="hl">[{v.label}]</mark>
                  {v.required ? null : <span className="ml-2 text-label font-normal text-text-secondary">선택</span>}
                </dt>
                <dd className="text-body-sm text-text-secondary">예: {v.placeholder}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </section>
  );
}
