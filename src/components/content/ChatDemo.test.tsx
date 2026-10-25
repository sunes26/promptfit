import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Chat, ChatDemo } from "./ChatDemo";
import { Step, Steps } from "./Steps";

afterEach(cleanup);

describe("ChatDemo", () => {
  it("전 라벨은 빨간펜 색, 후 라벨은 강조색으로 보여 준다", () => {
    render(
      <>
        <ChatDemo tone="before" label="전 · 조건 없이">
          <Chat role="me">회의록 정리해 줘</Chat>
        </ChatDemo>
        <ChatDemo tone="after" label="후 · 조건을 넣고">
          <Chat role="ai" tool="claude">
            정리했어요
          </Chat>
        </ChatDemo>
      </>,
    );
    expect(screen.getByText("전 · 조건 없이").className).toContain("text-pen-red");
    expect(screen.getByText("후 · 조건을 넣고").className).toContain("text-accent");
  });

  it("내 말풍선은 오른쪽, AI 답변은 도구 이름과 함께 보여 준다", () => {
    const { container } = render(
      <ChatDemo tone="after" label="후">
        <Chat role="me">질문</Chat>
        <Chat role="ai" tool="gemini">
          답변
        </Chat>
      </ChatDemo>,
    );
    expect(container.querySelector('[data-chat-role="me"]')?.className).toContain("self-end");
    expect(screen.getByText("Gemini")).toBeTruthy();
    expect(container.querySelector('[data-chat-role="ai"]')?.textContent).toContain("답변");
  });
});

describe("Steps", () => {
  it("순서 있는 목록으로 단계 제목과 설명을 보여 준다", () => {
    render(
      <Steps>
        <Step title="복사하기">복사를 눌러요.</Step>
        <Step title="붙여 넣기">채팅창에 붙여요.</Step>
      </Steps>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("붙여 넣기")).toBeTruthy();
  });
});
