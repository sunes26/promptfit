import { describe, expect, it } from "vitest";
import { buildSearchDocs, excerptFromMdx } from "@/lib/search/build-index";
import { excerptOf, mdxToPlainText } from "@/lib/search/mdx-text";

const facts: Record<string, string> = { "claude.free.limit": "5시간 단위 한도", "tool.recommended": "ChatGPT" };
const resolve = (id: string) => facts[id];
const plain = (body: string) => mdxToPlainText(body, resolve);

describe("mdxToPlainText: v2 부품", () => {
  it("<Fact>는 값 글자로 바꾼다(문장 안에서 이어 읽힌다)", () => {
    expect(plain('무료 한도는 <Fact id="claude.free.limit" />이에요.')).toBe("무료 한도는 5시간 단위 한도이에요.");
    expect(plain('추천: <Fact id="tool.recommended" stamp={false} />')).toBe("추천: ChatGPT");
  });

  it("값을 모르는 <Fact>는 흔적 없이 사라진다", () => {
    expect(plain('앞 <Fact id="nope" /> 뒤')).toBe("앞 뒤");
    expect(plain("앞 <Fact /> 뒤")).toBe("앞 뒤");
  });

  it("<ToolTab>은 도구 이름으로 시작하는 글이 된다", () => {
    const out = plain(
      '<ToolTabs>\n<ToolTab tool="chatgpt" verified="2026-12-07">\n왼쪽 메뉴에서 새 채팅을 눌러요.\n</ToolTab>\n<ToolTab tool="gemini" verified="2026-12-07">\n입력창에 써요.\n</ToolTab>\n</ToolTabs>',
    );
    expect(out).toBe("ChatGPT: 왼쪽 메뉴에서 새 채팅을 눌러요. Gemini: 입력창에 써요.");
  });

  it("유료 필요 탭은 무료 대체 안내를 글로 남긴다(속성 값 안의 > 에도 안 속는다)", () => {
    const out = plain(
      '<ToolTab tool="claude" verified="2026-12-07" paid="required" freeAlt="무료 계정에서 A > B 순서로 해요">\n본문\n</ToolTab>',
    );
    expect(out).toBe("Claude: 무료로 하려면 무료 계정에서 A > B 순서로 해요. 본문");
  });

  it("감싸는 부품은 태그만 지우고 안의 글은 남긴다", () => {
    const body = [
      "<Today>\n오늘은 한 가지만 해요.\n</Today>",
      '<More>\n개념을 더 봐요.\n</More>',
      '<Variant who="life">\n가족 안부 글을 써요.\n</Variant>',
      "<Stuck>\n안 열리면 새로고침해요.\n</Stuck>",
      '<Term id="prompt">프롬프트</Term>가 뭔가요?',
    ].join("\n");
    expect(plain(body)).toBe(
      "오늘은 한 가지만 해요. 개념을 더 봐요. 가족 안부 글을 써요. 안 열리면 새로고침해요. 프롬프트가 뭔가요?",
    );
  });

  it("글이 없는 부품(<SavePoint>, <StuckLink>, <ToolChooser>)은 사라진다", () => {
    const out = plain('앞\n<SavePoint id="after-signup" />\n<StuckLink />\n<ToolChooser recommended="chatgpt" />\n뒤');
    expect(out).toBe("앞 뒤");
  });

  it("MDX 주석과 코드 블록은 색인하지 않는다", () => {
    expect(plain("앞 {/* 검수 메모 */} 뒤\n```\n<Fact id=\"claude.free.limit\" />\n코드\n```\n끝")).toBe("앞 뒤 끝");
  });

  it("태그 이름이 소문자인 HTML 태그와 속성 안의 따옴표도 안전하게 지운다", () => {
    expect(plain('<div class="a>b" data-x=\'c\'>글</div>')).toBe("글");
  });

  it("글 속의 부등호는 지키고 마크다운 기호만 걷어낸다", () => {
    expect(plain("2 < 3 이고 **굵게** [링크](/a) 글")).toBe("2 < 3 이고 굵게 링크 글");
  });
});

describe("excerptOf / excerptFromMdx", () => {
  it("글자 수로 자른다", () => {
    expect(excerptOf("가나다라마", 3)).toBe("가나다");
    expect(Array.from(excerptOf("😀".repeat(10), 4))).toHaveLength(4);
  });

  it("실제 facts.json의 값을 기본으로 쓴다", () => {
    expect(excerptFromMdx('추천 도구는 <Fact id="tool.recommended" />예요.')).toBe("추천 도구는 ChatGPT예요.");
  });
});

describe("색인 문서에 부품 태그가 새지 않는다", () => {
  const docs = buildSearchDocs();

  it("본문 요약에 JSX 태그나 Fact 표식이 없다", () => {
    expect(docs.length).toBeGreaterThan(0);
    for (const d of docs) {
      expect(d.text, d.id).not.toMatch(/<\/?[A-Za-z]/);
      expect(d.text, d.id).not.toMatch(/\{\/\*|<Fact|ToolTab|SavePoint/);
    }
  });
});
