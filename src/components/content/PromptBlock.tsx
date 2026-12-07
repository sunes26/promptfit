import type { ReactNode } from "react";
import { NoAdsZone } from "@/components/ui/AdSlot";
import { PromptActions } from "./PromptActions";
import { nodeToText } from "./prompt-text";
import type { PromptTool } from "./prompt-links";

export interface PromptBlockProps {
  tool?: PromptTool;
  /** MDX 본문. <mark>는 형광펜으로 보인다. */
  children?: ReactNode;
  /** children 대신 쓰는 순수 글자 */
  text?: string;
  openUrl?: string;
}

export function PromptBlock({ tool = "chatgpt", children, text, openUrl }: PromptBlockProps) {
  const plain = (text ?? nodeToText(children)).trim();

  return (
    <NoAdsZone>
      {/* 시안 33:235·31:302: 잉크 바탕 상자. 본문은 흰 90%(대비 약 13:1), 머리줄 라벨은 text-disabled(6.4:1). */}
      <div
        data-surface="dark"
        className="my-6 overflow-hidden rounded-card bg-bg-inverse"
        role="group"
        aria-label="프롬프트"
      >
        <PromptActions text={plain} tool={tool} openUrl={openUrl} />
        <div className="whitespace-pre-wrap px-5 pb-[22px] pt-3 text-body-sm leading-[1.85] text-text-inverse/90 [&_:is(p,li,strong,em)]:text-inherit [&_p]:m-0 [&_p+p]:mt-4">
          {text !== undefined ? <HighlightedText text={text} /> : children}
        </div>
      </div>
    </NoAdsZone>
  );
}

/** text 문자열의 [빈칸] 같은 대괄호 구절을 형광펜으로 표시한다. */
function HighlightedText({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]\n]+\])/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith("[") && part.endsWith("]") ? (
          <mark key={index} className="hl">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
