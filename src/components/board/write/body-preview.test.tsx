import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { BodyField } from "./BodyField";

afterEach(cleanup);

function Harness({ initial = "", error }: { initial?: string; error?: string }) {
  const [value, setValue] = useState(initial);
  const [message, setMessage] = useState<string | undefined>(undefined);
  return (
    <>
      <BodyField
        value={value}
        error={message}
        textareaRef={null}
        promptLabel="프롬프트"
        onChange={(next) => {
          setValue(next);
          setMessage(undefined);
        }}
        onFormat={() => {}}
        onInsertImage={() => {}}
      />
      <button type="button" onClick={() => setMessage(error)}>
        검사
      </button>
    </>
  );
}

const tab = (name: string) => screen.getByRole("button", { name });
const textarea = () => document.getElementById("write-body") as HTMLTextAreaElement;

describe("글쓰기 미리보기", () => {
  it("미리보기는 상세와 같은 서식으로 그리고, 쓰기로 돌아오면 원문이 그대로다", () => {
    const source = "**중요** [문서](https://example.com)\n- 하나\n```\n요청\n```";
    const { container } = render(<Harness initial={source} />);
    expect(tab("쓰기")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(tab("미리보기"));
    expect(tab("미리보기")).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector("strong")).toHaveTextContent("중요");
    expect(screen.getByRole("link", { name: "문서" })).toHaveAttribute("href", "https://example.com");
    expect(screen.getByRole("listitem")).toHaveTextContent("하나");
    expect(container.querySelector("blockquote")).toHaveTextContent("요청");
    expect(screen.getByRole("button", { name: "프롬프트 복사" })).toBeInTheDocument();
    expect(textarea()).not.toBeVisible();
    expect(screen.queryByRole("button", { name: "굵게 서식 넣기" })).toBeNull();

    fireEvent.click(tab("쓰기"));
    expect(textarea()).toBeVisible();
    expect(textarea().value).toBe(source);
  });

  it("내용이 없으면 안내를 보여 준다", () => {
    render(<Harness />);
    fireEvent.click(tab("미리보기"));
    expect(screen.getByText("미리 볼 내용이 없어요.")).toBeInTheDocument();
  });

  it("미리보기에서 내용 오류가 나면 쓰기로 돌아가 입력칸에 초점을 주고, 입력해도 머문다", () => {
    render(<Harness error="내용을 입력해 주세요." />);
    fireEvent.click(tab("미리보기"));
    fireEvent.click(screen.getByRole("button", { name: "검사" }));
    expect(textarea()).toBeVisible();
    expect(textarea()).toHaveFocus();
    fireEvent.change(textarea(), { target: { value: "내용" } });
    expect(textarea()).toBeVisible();
  });
});
