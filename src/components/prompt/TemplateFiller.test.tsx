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
    expect(screen.getByRole("link", { name: /ChatGPT에서 열기/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Gemini에서 열기.*복사한 뒤 새 창/ })).toBeInTheDocument();
  });
});
