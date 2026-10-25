import { Children, isValidElement, type ReactNode } from "react";

/** 서버에서 children(MDX 포함)의 글자만 뽑아 복사용 문자열로 만든다. */
export function nodeToText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    const inner = Children.toArray(node.props.children).map(nodeToText).join("");
    return node.type === "p" || node.type === "br" ? inner + "\n" : inner;
  }
  return "";
}
