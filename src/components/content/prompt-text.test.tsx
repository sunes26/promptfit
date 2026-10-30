import { describe, expect, it } from "vitest";
import { asPromptParagraph, nodeToText } from "./prompt-text";

const MdxP = asPromptParagraph((props: { children?: React.ReactNode }) => <p>{props.children}</p>);

describe("nodeToText", () => {
  it("keeps line breaks inside a paragraph", () => {
    expect(nodeToText(<p>{"첫 줄\n둘째 줄"}</p>).trim()).toBe("첫 줄\n둘째 줄");
  });

  it("separates plain <p> paragraphs with a blank line", () => {
    expect(nodeToText([<p key="a">가</p>, <p key="b">나</p>]).trim()).toBe("가\n\n나");
  });

  it("treats the MDX paragraph component as a paragraph", () => {
    const text = nodeToText([
      <MdxP key="a">{"정리해 줘.\n짧게."}</MdxP>,
      <MdxP key="b">
        <mark>[회의록 붙여넣기]</mark>
      </MdxP>,
    ]);
    expect(text.trim()).toBe("정리해 줘.\n짧게.\n\n[회의록 붙여넣기]");
  });

  it("turns <br> into a line break", () => {
    expect(nodeToText(<p>가<br />나</p>).trim()).toBe("가\n나");
  });
});
