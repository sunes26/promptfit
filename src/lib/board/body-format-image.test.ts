import { describe, expect, it } from "vitest";
import { parseBody, stripFormat } from "./body-format";

const ID = "123e4567-e89b-42d3-a456-426614174000";
const src = `/api/board/images/${ID}.png`;

describe("첨부 이미지 블록", () => {
  it("한 줄 전체가 우리 이미지 주소면 image 블록이 된다", () => {
    expect(parseBody(`앞 글\n![화면 캡처](${src})\n뒤 글`)).toEqual([
      { type: "paragraph", children: [{ type: "text", text: "앞 글" }] },
      { type: "image", src, alt: "화면 캡처" },
      { type: "paragraph", children: [{ type: "text", text: "뒤 글" }] },
    ]);
  });

  it("목록 사이에 있으면 목록을 끊는다", () => {
    const blocks = parseBody(`- 하나\n![x](${src})\n- 둘`);
    expect(blocks.map((b) => b.type)).toEqual(["list", "image", "list"]);
  });

  it("다른 주소의 이미지 문법·글자가 섞인 줄은 글자 그대로 둔다(외부 추적 이미지 금지)", () => {
    for (const line of [
      "![x](https://evil.example/t.png)",
      `글 ![x](${src})`,
      `![x](${src}) 글`,
      "![x](javascript:alert(1))",
    ]) {
      const blocks = parseBody(line);
      expect(blocks).toHaveLength(1);
      expect(blocks[0]?.type).toBe("paragraph");
    }
  });

  it("코드 블록 안의 이미지 줄은 프롬프트 글자로만 남는다", () => {
    expect(parseBody("```\n![x](" + src + ")\n```")).toEqual([{ type: "prompt", text: `![x](${src})` }]);
  });

  it("stripFormat은 이미지 줄을 빈 문자열로 만든다", () => {
    expect(stripFormat(`![x](${src})`)).toBe("");
    // 다른 주소는 이미지가 아니라 평범한 글(링크 문법)로만 다룬다.
    expect(stripFormat("![x](https://evil.example/t.png)")).not.toBe("");
  });
});
