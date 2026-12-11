import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TemplateFiller } from "./TemplateFiller";

const track = vi.fn();
vi.mock("@/lib/analytics", () => ({ track: (...args: unknown[]) => track(...args) }));

const variables = [
  { key: "who", label: "받는 사람", placeholder: "김 과장님", required: true },
  { key: "when", label: "날짜", placeholder: "10월 28일", required: false },
];
const template = "{{who}}께 보낼 메일. 날짜: {{when}}";

beforeEach(() => {
  track.mockClear();
});
afterEach(cleanup);

function setup() {
  return render(<TemplateFiller promptId="p-1" template={template} variables={variables} tools={["chatgpt", "gemini"]} />);
}

describe("TemplateFiller", () => {
  it("변수마다 라벨 입력칸이 있다", () => {
    setup();
    expect(screen.getByLabelText(/받는 사람/)).toBeInTheDocument();
    expect(screen.getByLabelText(/날짜/)).toBeInTheDocument();
  });

  it("입력하면 미리보기에 형광펜으로 들어간다", async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByLabelText(/받는 사람/), "박 팀장님");
    const mark = screen.getByText("박 팀장님", { selector: "mark" });
    expect(mark).toHaveClass("hl");
    expect(screen.getByText("[날짜]")).toBeInTheDocument();
  });

  it("복사하면 빈칸은 [라벨]로 남고 안내가 뜨며, 분석에는 id만 보낸다", async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByLabelText(/받는 사람/), "박 팀장님");
    await user.click(screen.getByRole("button", { name: "복사" }));
    expect(await navigator.clipboard.readText()).toBe("박 팀장님께 보낼 메일. 날짜: [날짜]");
    expect(await screen.findByText(/빈칸 1개가 남아 있어요/)).toBeInTheDocument();
    expect(track).toHaveBeenCalledWith("prompt_copy", { tool: "chatgpt", prompt_id: "p-1" });
    expect(JSON.stringify(track.mock.calls)).not.toContain("박 팀장님");
  });

  it("모두 채우면 안내가 없다", async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByLabelText(/받는 사람/), "A");
    await user.type(screen.getByLabelText(/날짜/), "B");
    await user.click(screen.getByRole("button", { name: "복사" }));
    expect(await navigator.clipboard.readText()).toBe("A께 보낼 메일. 날짜: B");
    expect(screen.queryByText(/빈칸 \d+개/)).toBeNull();
  });

  it("ChatGPT는 열기 링크, Gemini는 복사 후 열기", () => {
    setup();
    expect(screen.getByRole("link", { name: /ChatGPT 열기/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Gemini 열기.*복사한 뒤 새 창/ })).toBeInTheDocument();
  });

  it("actions·copyBarStart는 함수로 주면 지금 입력값을 받는다", async () => {
    const user = userEvent.setup();
    render(
      <TemplateFiller
        promptId="p-1"
        template={template}
        variables={variables}
        tools={["chatgpt"]}
        actions={(v) => <p>동작:{v.who ?? "없음"}</p>}
        copyBarStart={(v) => <p>막대:{v.who ?? "없음"}</p>}
      />,
    );
    expect(screen.getByText("동작:없음")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/받는 사람/), "박");
    expect(screen.getByText("동작:박")).toBeInTheDocument();
    expect(screen.getByText("막대:박")).toBeInTheDocument();
  });

  it("아래 복사 막대는 copyBarStart를 줄 때만 있다", () => {
    setup();
    expect(screen.queryByTestId("mobile-copy-bar")).toBeNull();
    expect(screen.queryByRole("button", { name: "프롬프트 복사하기" })).toBeNull();
  });

  it("아래 복사 막대는 채운 글을 복사하고, 미리보기 복사 버튼은 좁은 화면에서 숨긴다", async () => {
    const user = userEvent.setup();
    render(
      <TemplateFiller
        promptId="p-1"
        template={template}
        variables={variables}
        tools={["chatgpt"]}
        layout="split"
        intro={<h1>제목</h1>}
        copyBarStart={<button type="button">저장</button>}
      >
        <p>본문</p>
      </TemplateFiller>,
    );
    const bar = screen.getByTestId("mobile-copy-bar");
    expect(bar).toHaveClass("sticky", "bottom-0", "md:hidden");
    expect(bar).toContainElement(screen.getByRole("button", { name: "저장" }));
    expect(screen.getByRole("button", { name: "복사" })).toHaveClass("max-md:hidden");
    // 막대는 본문 뒤에 와서 마지막 글을 가리지 않는다.
    expect(screen.getByText("본문").compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.type(screen.getByLabelText(/받는 사람/), "박 팀장님");
    await user.click(screen.getByRole("button", { name: "프롬프트 복사하기" }));
    expect(await navigator.clipboard.readText()).toBe("박 팀장님께 보낼 메일. 날짜: [날짜]");
    expect(await screen.findByText(/빈칸 1개가 남아 있어요/)).toBeInTheDocument();
    expect(track).toHaveBeenCalledWith("prompt_copy", { tool: "chatgpt", prompt_id: "p-1" });
  });
});
