import { Children, isValidElement, type ReactNode } from "react";

const PARAGRAPH_FLAG = "promptParagraph";

/** MDX의 p처럼 <p>를 대신 그리는 부품을 문단으로 표시한다(복사할 때 문단 사이에 빈 줄). */
export function asPromptParagraph<T extends object>(component: T): T {
  return Object.assign(component, { [PARAGRAPH_FLAG]: true });
}

function isParagraph(type: unknown): boolean {
  if (type === "p") return true;
  return typeof type === "function" && (type as unknown as Record<string, unknown>)[PARAGRAPH_FLAG] === true;
}

/** 서버에서 children(MDX 포함)의 글자만 뽑아 복사용 문자열로 만든다. */
export function nodeToText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    if (node.type === "br") return "\n";
    const inner = Children.toArray(node.props.children).map(nodeToText).join("");
    return isParagraph(node.type) ? `${inner.trim()}\n\n` : inner;
  }
  return "";
}
