import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { useMDXComponents } from "@/mdx-components";

afterEach(cleanup);

describe("MDX 코드 블록", () => {
  it("가로 스크롤 영역인 pre는 키보드 초점을 받는다", () => {
    const Pre = useMDXComponents().pre as React.ComponentType<React.ComponentProps<"pre">>;
    const { container } = render(<Pre>코드</Pre>);
    const pre = container.querySelector("pre");
    expect(pre).toHaveAttribute("tabindex", "0");
    expect(pre).toHaveClass("overflow-x-auto");
  });
});
