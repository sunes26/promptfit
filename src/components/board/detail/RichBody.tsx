import type { Block, Inline } from "@/lib/board/body-format";
import { BOARD_IMAGE_DEFAULT_ALT } from "@/lib/board/image-format";
import { PromptBlock, type PromptBlockSource } from "./PromptBlock";

function InlineNodes({ nodes }: { nodes: readonly Inline[] }) {
  return nodes.map((node, index) => {
    if (node.type === "text") return node.text;
    if (node.type === "bold") {
      return (
        <strong key={index} className="font-bold">
          <InlineNodes nodes={node.children} />
        </strong>
      );
    }
    return (
      <a
        key={index}
        href={node.href}
        target="_blank"
        rel="nofollow ugc noopener noreferrer"
        className="break-all text-accent underline underline-offset-4"
      >
        <InlineNodes nodes={node.children} />
      </a>
    );
  });
}

/** 해석한 본문 조각을 그린다. 문자열은 React가 이스케이프하므로 HTML은 글자로만 보인다. */
export function RichBody({
  blocks,
  promptLabel,
  source,
}: {
  blocks: readonly Block[];
  promptLabel: string;
  /** 글 상세에서만 준다(작성 미리보기에는 없다) */
  source?: PromptBlockSource;
}) {
  return blocks.map((block, index) => {
    if (block.type === "prompt") return <PromptBlock key={index} label={promptLabel} text={block.text} source={source} />;
    if (block.type === "image") {
      const caption = block.alt.trim();
      const showCaption = caption !== "" && caption !== BOARD_IMAGE_DEFAULT_ALT;
      return (
        <figure key={index} className="flex flex-col gap-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- 비공개 버킷을 세션으로 읽어 내려주는 같은 출처 API 주소라 next/image 최적화 대상이 아니다(src는 첨부 이미지 주소만 통과한다). */}
          <img
            src={block.src}
            alt={block.alt}
            loading="lazy"
            decoding="async"
            className="h-auto max-w-full rounded-[10px] border border-border-strong"
          />
          {showCaption ? (
            <figcaption className="text-caption text-text-secondary">{caption}</figcaption>
          ) : null}
        </figure>
      );
    }
    if (block.type === "list") {
      return (
        <ul key={index} className="list-disc pl-5">
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}>
              <InlineNodes nodes={item} />
            </li>
          ))}
        </ul>
      );
    }
    return (
      <p key={index}>
        <InlineNodes nodes={block.children} />
      </p>
    );
  });
}
