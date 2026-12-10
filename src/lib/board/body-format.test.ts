import { describe, expect, it } from "vitest";
import { insertFormat } from "@/components/board/write/editor-format";
import { parseBody, parseInline, stripFormat } from "./body-format";

describe("parseInline", () => {
  it("굵게와 http(s) 링크를 조각으로 나눈다", () => {
    expect(parseInline("앞 **굵은** 뒤 [문서](https://example.com/a) 끝")).toEqual([
      { type: "text", text: "앞 " },
      { type: "bold", children: [{ type: "text", text: "굵은" }] },
      { type: "text", text: " 뒤 " },
      { type: "link", href: "https://example.com/a", children: [{ type: "text", text: "문서" }] },
      { type: "text", text: " 끝" },
    ]);
  });

  it("주소가 http(s)가 아니거나 비어 있으면 글자 그대로 둔다", () => {
    for (const text of ["[x](javascript:alert(1))", "[x](data:text/html,a)", "[x](https://)", "**", "[x]"]) {
      expect(parseInline(text)).toEqual([{ type: "text", text }]);
    }
  });

  it("괄호가 든 주소도 끝까지 잡는다", () => {
    expect(parseInline("[위키](https://en.wikipedia.org/wiki/A_(b))")[0]).toMatchObject({
      href: "https://en.wikipedia.org/wiki/A_(b)",
    });
  });
});

describe("parseBody", () => {
  it("문단, 목록, 프롬프트 블록을 순서대로 나눈다", () => {
    const blocks = parseBody("첫 줄\n\n- 하나\n- 둘\n```\n  들여쓴 줄\n\n- 목록 아님\n```\n끝");
    expect(blocks.map((b) => b.type)).toEqual(["paragraph", "list", "prompt", "paragraph"]);
    expect(blocks[1]).toMatchObject({ items: [expect.any(Array), expect.any(Array)] });
    expect(blocks[2]).toEqual({ type: "prompt", text: "  들여쓴 줄\n\n- 목록 아님" });
  });

  it("닫히지 않은 ``` 는 글자 그대로 둔다", () => {
    expect(parseBody("```\n내용").map((b) => b.type)).toEqual(["paragraph", "paragraph"]);
  });
});

describe("툴바가 넣은 서식은 상세에서 알아본다", () => {
  const run = (text: string, from: number, to: number, kind: "bold" | "list" | "link" | "prompt") =>
    insertFormat(text, from, to, kind).text;

  it("굵게 (여러 줄 선택 포함)", () => {
    const blocks = parseBody(run("가나\n다라", 0, 5, "bold"));
    expect(blocks).toEqual([
      { type: "paragraph", children: [{ type: "bold", children: [{ type: "text", text: "가나" }] }] },
      { type: "paragraph", children: [{ type: "bold", children: [{ type: "text", text: "다라" }] }] },
    ]);
  });

  it("목록 / 프롬프트 블록", () => {
    expect(parseBody(run("가\n나", 0, 3, "list"))[0]?.type).toBe("list");
    expect(parseBody(run("앞 프롬프트 뒤", 2, 6, "prompt")).map((b) => b.type)).toEqual([
      "paragraph",
      "prompt",
      "paragraph",
    ]);
  });

  it("링크: 주소를 채우면 링크가 된다", () => {
    const next = insertFormat("문서 보기", 0, 2, "link");
    const text = next.text.slice(0, next.selectionStart) + "https://example.com" + next.text.slice(next.selectionEnd);
    expect(parseBody(text)[0]).toMatchObject({
      children: [{ type: "link", href: "https://example.com" }, { type: "text", text: " 보기" }],
    });
  });
});

describe("stripFormat", () => {
  it("설명 글에서 서식 기호를 뺀다", () => {
    expect(stripFormat("**굵게** [링크](https://a.com) 입니다")).toBe("굵게 링크 입니다");
    expect(stripFormat("- 항목")).toBe("항목");
    expect(stripFormat("```")).toBe("");
  });
});

describe("리뷰에서 나온 경우", () => {
  it("``` 뒤에 글이 붙은 줄은 블록 표시가 아니라 글자다", () => {
    const blocks = parseBody("```이렇게 보내 보세요\n내용\n``` 이상입니다");
    expect(blocks.map((b) => b.type)).toEqual(["paragraph", "paragraph", "paragraph"]);
  });

  it("목록 줄을 굵게 해도 목록으로 남는다", () => {
    for (const source of ["- 하나", "- 하나\n- 둘"]) {
      const text = insertFormat(source, 0, source.length, "bold").text;
      expect(parseBody(text).map((b) => b.type)).toEqual(["list"]);
      expect(text).toContain("- **하나**");
    }
  });
});
