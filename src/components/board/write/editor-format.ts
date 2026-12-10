import { BOARD_IMAGE_DEFAULT_ALT } from "@/lib/board/image-format";

export type FormatKind = "bold" | "list" | "link" | "prompt";

export interface EditorState {
  readonly text: string;
  readonly selectionStart: number;
  readonly selectionEnd: number;
}

const BOLD_PLACEHOLDER = "굵게";
const LIST_PLACEHOLDER = "항목";
const LINK_PLACEHOLDER = "링크 텍스트";
const LINK_URL = "https://";
const PROMPT_PLACEHOLDER = "프롬프트를 입력하세요";

function splice(text: string, start: number, end: number, insert: string): string {
  return text.slice(0, start) + insert + text.slice(end);
}

function atLineStart(text: string, index: number): boolean {
  return index === 0 || text[index - 1] === "\n";
}

function wrapInline(text: string, start: number, end: number, before: string, after: string, placeholder: string): EditorState {
  const inner = start === end ? placeholder : text.slice(start, end);
  const next = splice(text, start, end, `${before}${inner}${after}`);
  const innerStart = start + before.length;
  return { text: next, selectionStart: innerStart, selectionEnd: innerStart + inner.length };
}

/** 굵게는 한 줄 안에서만 알아보므로 줄마다 감싸고, 목록 기호는 밖에 남긴다. */
function formatBold(text: string, start: number, end: number): EditorState {
  const selected = text.slice(start, end);
  if (!selected.includes("\n") && !selected.startsWith("- ")) {
    return wrapInline(text, start, end, "**", "**", BOLD_PLACEHOLDER);
  }
  const wrapped = selected
    .split("\n")
    .map((line) => {
      const prefix = line.startsWith("- ") ? "- " : "";
      const rest = line.slice(prefix.length);
      return rest.trim() ? `${prefix}**${rest}**` : line;
    })
    .join("\n");
  return { text: splice(text, start, end, wrapped), selectionStart: start, selectionEnd: start + wrapped.length };
}

function formatLink(text: string, start: number, end: number): EditorState {
  const label = start === end ? LINK_PLACEHOLDER : text.slice(start, end);
  const next = splice(text, start, end, `[${label}](${LINK_URL})`);
  // 글자를 골라 둔 경우엔 주소 칸을, 아닌 경우엔 링크 텍스트를 바로 고쳐 쓰게 선택해 둔다.
  if (start === end) {
    return { text: next, selectionStart: start + 1, selectionEnd: start + 1 + label.length };
  }
  const urlStart = start + label.length + 3;
  return { text: next, selectionStart: urlStart, selectionEnd: urlStart + LINK_URL.length };
}

function formatList(text: string, start: number, end: number): EditorState {
  if (start === end) {
    const lead = atLineStart(text, start) ? "" : "\n";
    const next = splice(text, start, end, `${lead}- ${LIST_PLACEHOLDER}`);
    const itemStart = start + lead.length + 2;
    return { text: next, selectionStart: itemStart, selectionEnd: itemStart + LIST_PLACEHOLDER.length };
  }
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const block = text.slice(lineStart, end);
  const prefixed = block
    .split("\n")
    .map((line) => (line.startsWith("- ") ? line : `- ${line}`))
    .join("\n");
  const next = splice(text, lineStart, end, prefixed);
  return { text: next, selectionStart: lineStart, selectionEnd: lineStart + prefixed.length };
}

function formatPrompt(text: string, start: number, end: number): EditorState {
  const inner = start === end ? PROMPT_PLACEHOLDER : text.slice(start, end);
  const lead = atLineStart(text, start) ? "" : "\n";
  const trail = end >= text.length || text[end] === "\n" ? "" : "\n";
  const next = splice(text, start, end, `${lead}\`\`\`\n${inner}\n\`\`\`${trail}`);
  const innerStart = start + lead.length + 4;
  return { text: next, selectionStart: innerStart, selectionEnd: innerStart + inner.length };
}

/**
 * 선택 영역에 마크다운 유사 문법을 넣은 새 상태를 돌려준다(원본은 건드리지 않는다).
 * 선택한 글자가 없으면 자리표시 문구를 넣고 그 문구를 선택해 바로 고쳐 쓰게 한다.
 */
export function insertFormat(text: string, selectionStart: number, selectionEnd: number, kind: FormatKind): EditorState {
  const lo = Math.max(0, Math.min(selectionStart, selectionEnd, text.length));
  const hi = Math.min(text.length, Math.max(selectionStart, selectionEnd));
  switch (kind) {
    case "bold":
      return formatBold(text, lo, hi);
    case "list":
      return formatList(text, lo, hi);
    case "link":
      return formatLink(text, lo, hi);
    case "prompt":
      return formatPrompt(text, lo, hi);
  }
}

const IMAGE_ALT = BOARD_IMAGE_DEFAULT_ALT;

/** 커서 위치에 이미지 줄을 넣는다(앞 글자가 같은 줄에 있으면 줄을 바꾼다). 커서는 넣은 줄 다음에 둔다. */
export function insertImage(text: string, selectionStart: number, selectionEnd: number, url: string): EditorState {
  const lo = Math.max(0, Math.min(selectionStart, selectionEnd, text.length));
  const hi = Math.min(text.length, Math.max(selectionStart, selectionEnd));
  const lead = atLineStart(text, lo) ? "" : "\n";
  const inserted = `${lead}![${IMAGE_ALT}](${url})\n`;
  const cursor = lo + inserted.length;
  return { text: splice(text, lo, hi, inserted), selectionStart: cursor, selectionEnd: cursor };
}
