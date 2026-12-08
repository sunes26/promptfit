import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Term } from "./Term";

afterEach(cleanup);

describe("Term", () => {
  it("본문 글을 점선 버튼으로 그린다(글이 없으면 쉬운 말)", () => {
    const { container } = render(
      <p>
        <Term id="token">글자 조각</Term> / <Term id="prompt" />
      </p>,
    );
    expect(container.querySelector('[data-term="token"]')).toHaveTextContent("글자 조각");
    expect(container.querySelector('[data-term="prompt"]')).toHaveTextContent("AI에게 보내는 질문·부탁 글");
  });

  it("누르면 풀이 시트가 열리고 용어 풀이 모음으로 링크한다", () => {
    render(<Term id="token">글자 조각</Term>);
    fireEvent.click(screen.getByRole("button", { name: /토큰 뜻 보기/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("글자 조각");
    expect(dialog).toHaveTextContent("토큰");
    expect(dialog).toHaveTextContent("잘게 쪼갠 조각");
    expect(screen.getByRole("link", { name: "용어 풀이 모아 보기" })).toHaveAttribute("href", "/glossary#token");
  });

  it("없는 용어 id는 던진다", () => {
    expect(() => render(<Term id="nope">x</Term>)).toThrow(/없는 용어 id/);
  });

  it("버튼은 줄 높이를 바꾸지 않고 44px 높이의 눌림 영역(::before)을 가진다", () => {
    const { container } = render(<Term id="token">글자 조각</Term>);
    const cls = (container.querySelector('[data-term="token"]') as HTMLElement).className;
    expect(cls).toContain("relative");
    expect(cls).toContain("before:absolute");
    expect(cls).toContain("before:h-[44px]");
  });
});
