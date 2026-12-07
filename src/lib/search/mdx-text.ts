import { TOOL_LABEL, isTabTool } from "@/components/content/tool-tabs-model";

/**
 * MDX 본문 → 검색용 평문. 순수 함수라 파일을 읽지 않는다(Fact 값은 resolveFact로 받는다).
 *
 * 규격 v2 부품 처리:
 * - `<Fact id="…" />`  → 사실 값 글자로 바꾼다(없는 id면 지운다).
 * - `<ToolTab tool="claude" …>` → "Claude: "로 시작하게 하고, 유료 필요 탭은 무료 대체 안내도 글로 남긴다.
 * - `<More>` `<Today>` `<Check>` `<Stuck>` `<Variant>` `<Term>` 같은 감싸는 부품 → 태그만 지우고 안의 글은 남긴다.
 * - `<SavePoint …/>` `<StuckLink/>` 같은 안 감싸는 부품 → 글이 없으니 사라진다.
 */

export type FactResolver = (id: string) => string | undefined;

/** 태그 하나. 따옴표 속 ">"와 {…} 속 ">"에 속지 않도록 속성을 끊어 읽는다. */
const TAG = /<(\/?)([A-Za-z][\w.]*)((?:"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\}|[^>"'{}])*?)(\/?)>/g;
const MDX_COMMENT = /\{\/\*[\s\S]*?\*\/\}/g;

function attr(attrs: string, name: string): string | undefined {
  const m = new RegExp(String.raw`(?:^|\s)${name}\s*=\s*(?:"([^"]*)"|'([^']*)')`).exec(attrs);
  return m ? (m[1] ?? m[2]) : undefined;
}

function toolTabIntro(attrs: string): string {
  const tool = attr(attrs, "tool");
  const label = tool !== undefined && isTabTool(tool) ? TOOL_LABEL[tool] : "";
  const freeAlt = attr(attrs, "paid") === "required" ? attr(attrs, "freeAlt")?.trim() : undefined;
  const alt = freeAlt ? ` 무료로 하려면 ${freeAlt}.` : "";
  return label ? ` ${label}:${alt} ` : ` ${alt} `;
}

/** 문장 한가운데 끼는 태그. 지워도 앞뒤 글자를 띄우지 않는다("<Term>프롬프트</Term>가" → "프롬프트가"). */
const INLINE_TAGS = new Set(["Term", "a", "b", "code", "em", "i", "kbd", "mark", "span", "strong"]);

function replaceTag(
  closing: string,
  name: string,
  attrs: string,
  resolveFact: FactResolver | undefined,
): string {
  if (closing) return INLINE_TAGS.has(name) ? "" : " ";
  if (name === "Fact") {
    const id = attr(attrs, "id");
    return (id !== undefined ? resolveFact?.(id) : undefined) ?? " ";
  }
  if (name === "ToolTab") return toolTabIntro(attrs);
  return INLINE_TAGS.has(name) ? "" : " ";
}

/** 태그·마크다운 기호를 걷어낸 전체 평문. 길이를 자르지 않는다. */
export function mdxToPlainText(body: string, resolveFact?: FactResolver): string {
  return body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(MDX_COMMENT, " ")
    .replace(TAG, (_match, closing: string, name: string, attrs: string) =>
      replaceTag(closing, name, attrs, resolveFact),
    )
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 평문의 앞 max자(글자 단위: 이모지·한글이 중간에 잘리지 않는다). */
export function excerptOf(body: string, max: number, resolveFact?: FactResolver): string {
  return Array.from(mdxToPlainText(body, resolveFact)).slice(0, max).join("");
}
