import { RequestTemplateLink } from "./RequestTemplateLink";

/** 목록 끝 칸(4안 33:371): 원하는 템플릿이 없을 때 요청하러 가는 옅은 회색 상자. */
export function PromptRequestCard() {
  return (
    <section
      aria-labelledby="prompt-request-h"
      className="pv-request flex h-full flex-col items-center justify-center gap-2 rounded-panel bg-bg-surface p-6 text-center"
    >
      <h3 id="prompt-request-h" className="text-h4 font-bold text-text-primary">
        원하는 템플릿이 없나요?
      </h3>
      <p className="text-body-sm text-text-secondary">필요한 상황을 알려 주세요.</p>
      <RequestTemplateLink className="mt-1" />
    </section>
  );
}
