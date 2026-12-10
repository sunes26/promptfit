/**
 * 글쓰기 툴바(editor-format.ts)가 넣는 서식만 알아듣는 작은 해석기: **굵게**, [글자](http주소), `- ` 목록, ``` 프롬프트 블록,
 * 한 줄 전체가 `![설명](/api/board/images/<id>.<ext>)`인 첨부 이미지(우리 서버 주소만. 다른 주소의 이미지 문법은 글자 그대로).
 * 결과는 데이터 조각이고 HTML 문자열을 만들지 않는다. 그 밖의 문법과 HTML은 모두 글자 그대로 남는다.
 */
import { parseImageLine } from "./image-format";

export type Inline =
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "bold"; readonly children: readonly Inline[] }
  | { readonly type: "link"; readonly href: string; readonly children: readonly Inline[] };

export type Block =
  | { readonly type: "paragraph"; readonly children: readonly Inline[] }
  | { readonly type: "list"; readonly items: readonly (readonly Inline[])[] }
  | { readonly type: "prompt"; readonly text: string }
  | { readonly type: "image"; readonly src: string; readonly alt: string };

/** 굵게 | 링크(http·https만, 주소 안 괄호는 한 겹까지) */
const INLINE = /\*\*(.+?)\*\*|\[([^\]\n]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/g;
const FENCE = /^\s*```\s*$/;
const LIST_ITEM = /^\s*- +(.*)$/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) out.push({ type: "text", text: text.slice(last, match.index) });
    const [whole, bold, label, href] = match;
    out.push(
      bold !== undefined
        ? { type: "bold", children: parseInline(bold) }
        : { type: "link", href, children: parseInline(label) },
    );
    last = match.index + whole.length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

export function parseBody(raw: string): Block[] {
  const lines = raw.split(/\r?\n/);
  const blocks: Block[] = [];
  let items: Inline[][] = [];
  const flush = () => {
    if (items.length > 0) blocks.push({ type: "list", items });
    items = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (FENCE.test(line)) {
      const close = lines.findIndex((next, index) => index > i && FENCE.test(next));
      // 닫는 줄이 없으면 블록으로 보지 않고 글자 그대로 둔다.
      if (close > i) {
        flush();
        blocks.push({ type: "prompt", text: lines.slice(i + 1, close).join("\n") });
        i = close;
        continue;
      }
    }
    const image = parseImageLine(line);
    if (image) {
      flush();
      blocks.push({ type: "image", src: image.src, alt: image.alt });
      continue;
    }
    const item = LIST_ITEM.exec(line);
    if (item) {
      items.push(parseInline(item[1].trim()));
      continue;
    }
    flush();
    if (line.trim()) blocks.push({ type: "paragraph", children: parseInline(line.trim()) });
  }
  flush();
  return blocks;
}

/** 검색 설명처럼 글자만 필요한 곳에서 서식 기호를 뺀다. */
export function stripFormat(line: string): string {
  if (FENCE.test(line) || parseImageLine(line)) return "";
  const plain = (nodes: readonly Inline[]): string =>
    nodes.map((node) => (node.type === "text" ? node.text : plain(node.children))).join("");
  return plain(parseInline(line.replace(LIST_ITEM, "$1")));
}
