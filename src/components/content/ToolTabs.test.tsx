import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PREFS_STORAGE_KEY, prefsStore } from "@/lib/prefs/store";
import { ToolTab, ToolTabs } from "./ToolTabs";
import { collectToolTabs } from "./tool-tabs-model";

function Sample() {
  return (
    <ToolTabs>
      <ToolTab tool="chatgpt" verified="2026-12-07">
        ChatGPT 방법
      </ToolTab>
      <ToolTab tool="claude" verified="2026-12-06">
        Claude 방법
      </ToolTab>
      <ToolTab tool="gemini" verified="2026-12-05" paid="required" freeAlt="무료 계정으로 같은 질문을 해 보세요">
        Gemini 방법
      </ToolTab>
    </ToolTabs>
  );
}

function seed(value: unknown) {
  window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(value));
  prefsStore.invalidate();
}

describe("ToolTabs", () => {
  beforeEach(() => {
    window.localStorage.clear();
    prefsStore.invalidate();
  });

  it("server markup opens the first tab and keeps every panel in the DOM", () => {
    seed({ tool: "gemini" });
    const html = renderToString(<Sample />);
    expect(html).toContain("ChatGPT 방법");
    expect(html).toContain("Claude 방법");
    expect(html).toContain("Gemini 방법");
    // 서버 렌더는 저장값을 모르므로 첫 탭만 선택
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    const selected = html.split("<button").filter((chunk) => chunk.includes('aria-selected="true"'));
    expect(selected).toHaveLength(1);
    expect(selected[0]).toContain("ChatGPT");
  });

  it("defaults to the first tab when nothing is saved", () => {
    render(<Sample />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["ChatGPT", "Claude", "Gemini"]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("ChatGPT 방법");
  });

  it("switches to the saved tool after hydration", () => {
    seed({ tool: "claude" });
    render(<Sample />);
    expect(screen.getByRole("tab", { name: "Claude" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Claude 방법");
  });

  it("saves the tool when a tab is clicked and follows external changes", () => {
    render(<Sample />);
    fireEvent.click(screen.getByRole("tab", { name: "Gemini" }));
    expect(JSON.parse(window.localStorage.getItem(PREFS_STORAGE_KEY) ?? "{}").tool).toBe("gemini");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Gemini 방법");
    act(() => prefsStore.setTool("chatgpt"));
    expect(screen.getByRole("tab", { name: "ChatGPT" })).toHaveAttribute("aria-selected", "true");
  });

  it("moves with arrow keys, Home and End, saving each move", () => {
    render(<Sample />);
    const [a, b, c] = screen.getAllByRole("tab");
    fireEvent.keyDown(a, { key: "ArrowRight" });
    expect(b).toHaveAttribute("aria-selected", "true");
    expect(b).toHaveFocus();
    fireEvent.keyDown(b, { key: "End" });
    expect(c).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(c, { key: "ArrowRight" });
    expect(a).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(a, { key: "ArrowLeft" });
    expect(c).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(c, { key: "Home" });
    expect(a).toHaveFocus();
    expect(prefsStore.getSnapshot().tool).toBe("chatgpt");
  });

  it("uses roving tabindex and a labelled tablist", () => {
    render(<Sample />);
    expect(screen.getByRole("tablist")).toHaveAccessibleName("도구 선택");
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", tabs[0].id);
  });

  it("shows per-tab verified date and the name-may-change notice", () => {
    render(<Sample />);
    const panels = screen.getAllByRole("tabpanel", { hidden: true });
    expect(panels[0]).toHaveTextContent("2026-12-07");
    expect(panels[1]).toHaveTextContent("2026-12-06");
    expect(panels[0]).toHaveTextContent("화면 이름은 바뀔 수 있어요. 이름을 찾아 쓰세요.");
  });

  it("shows the paid badge with verified date and the free alternative", () => {
    seed({ tool: "gemini" });
    render(<Sample />);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveTextContent("유료 필요");
    expect(panel).toHaveTextContent("확인일 2026-12-05");
    expect(panel).toHaveTextContent("무료 대체 있음");
    expect(panel).toHaveTextContent("무료 계정으로 같은 질문을 해 보세요");
    expect(screen.getAllByText(/유료 필요/)).toHaveLength(1);
  });

  it("shows the 'same principle' note only when the saved tool is etc", () => {
    const { unmount } = render(<Sample />);
    expect(screen.queryByText(/원리는 같아요/)).not.toBeInTheDocument();
    unmount();
    seed({ tool: "etc" });
    render(<Sample />);
    expect(screen.getByText(/원리는 같아요\. 화면 이름만 달라요/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "ChatGPT" })).toHaveAttribute("aria-selected", "true");
  });

  it("falls back to the first tab when the saved tool has no tab here", () => {
    seed({ tool: "gemini" });
    render(
      <ToolTabs>
        <ToolTab tool="chatgpt" verified="2026-12-07">
          A
        </ToolTab>
        <ToolTab tool="claude" verified="2026-12-07">
          B
        </ToolTab>
      </ToolTabs>,
    );
    expect(screen.getByRole("tab", { name: "ChatGPT" })).toHaveAttribute("aria-selected", "true");
  });

  it("two ToolTabs on one page stay in sync", () => {
    render(
      <>
        <Sample />
        <Sample />
      </>,
    );
    fireEvent.click(screen.getAllByRole("tab", { name: "Claude" })[0]);
    expect(screen.getAllByRole("tab", { name: "Claude" }).map((t) => t.getAttribute("aria-selected"))).toEqual([
      "true",
      "true",
    ]);
  });
});

describe("ToolTabs authoring errors", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("throws when paid is set without freeAlt", () => {
    expect(() =>
      render(
        <ToolTabs>
          <ToolTab tool="gemini" verified="2026-12-07" paid="required">
            x
          </ToolTab>
        </ToolTabs>,
      ),
    ).toThrow(/freeAlt/);
  });

  it("throws when freeAlt is blank", () => {
    expect(() =>
      collectToolTabs(
        <ToolTab tool="gemini" verified="2026-12-07" paid="required" freeAlt="  ">
          x
        </ToolTab>,
      ),
    ).toThrow(/freeAlt/);
  });

  it("throws when verified is missing or malformed", () => {
    expect(() =>
      collectToolTabs(
        // @ts-expect-error verified is required
        <ToolTab tool="claude">x</ToolTab>,
      ),
    ).toThrow(/verified/);
    expect(() =>
      collectToolTabs(
        <ToolTab tool="claude" verified="12/07">
          x
        </ToolTab>,
      ),
    ).toThrow(/verified/);
  });

  it("throws on duplicate tools, unknown tools, stray content and empty tabs", () => {
    expect(() =>
      collectToolTabs([
        <ToolTab key="1" tool="claude" verified="2026-12-07">
          a
        </ToolTab>,
        <ToolTab key="2" tool="claude" verified="2026-12-07">
          b
        </ToolTab>,
      ]),
    ).toThrow(/두 번/);
    expect(() =>
      collectToolTabs(
        // @ts-expect-error unknown tool
        <ToolTab tool="llama" verified="2026-12-07">
          a
        </ToolTab>,
      ),
    ).toThrow(/ToolTab/);
    expect(() => collectToolTabs("그냥 글")).toThrow(/ToolTab/);
    expect(() => collectToolTabs(null)).toThrow(/하나도/);
  });
});
