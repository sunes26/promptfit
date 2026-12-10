import type { Block, Inline } from "@/lib/board/body-format";
import { PromptBlock } from "./PromptBlock";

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
export function RichBody({ blocks, promptLabel }: { blocks: readonly Block[]; promptLabel: string }) {
  return blocks.map((block, index) => {
    if (block.type === "prompt") return <PromptBlock key={index} label={promptLabel} text={block.text} />;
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
