import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { PREFS_STORAGE_KEY, prefsStore } from "@/lib/prefs/store";
import { ToolChooser } from "./ToolChooser";
import { ToolTab, ToolTabs } from "./ToolTabs";

describe("ToolChooser", () => {
  beforeEach(() => {
    window.localStorage.clear();
    prefsStore.invalidate();
  });

  it("renders three tool cards plus the 'already use one' option, none selected", () => {
    render(<ToolChooser />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(4);
    expect(radios.some((r) => (r as HTMLInputElement).checked)).toBe(false);
    expect(screen.getByRole("radio", { name: /ChatGPT/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Claude/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Gemini/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /이미 쓰는 도구가 있어요/ })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "처음엔 하나만 고르세요" })).toBeInTheDocument();
  });

  it("server markup has nothing selected even when a choice is stored", () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tool: "claude" }));
    prefsStore.invalidate();
    expect(renderToString(<ToolChooser />)).not.toMatch(/checked/);
  });

  it("persists the choice with a timestamp and confirms it", () => {
    render(<ToolChooser />);
    fireEvent.click(screen.getByRole("radio", { name: /Claude/ }));
    const stored = JSON.parse(window.localStorage.getItem(PREFS_STORAGE_KEY) ?? "{}");
    expect(stored.tool).toBe("claude");
    expect(Number.isNaN(Date.parse(stored.toolAt))).toBe(false);
    expect(screen.getByRole("radio", { name: /Claude/ })).toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("Claude로 정했어요");
    expect(screen.getByRole("status")).toHaveTextContent("이 기기에만 저장돼요");
  });

  it("stores etc for the 'already use one' option", () => {
    render(<ToolChooser />);
    fireEvent.click(screen.getByRole("radio", { name: /이미 쓰는 도구가 있어요/ }));
    expect(prefsStore.getSnapshot().tool).toBe("etc");
    expect(screen.getByRole("status")).toHaveTextContent("그대로 쓰기로 했어요");
  });

  it("restores a stored choice after mount and lets the user change it", () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tool: "gemini" }));
    prefsStore.invalidate();
    render(<ToolChooser />);
    expect(screen.getByRole("radio", { name: /Gemini/ })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: /ChatGPT/ }));
    expect(prefsStore.getSnapshot().tool).toBe("chatgpt");
    expect(screen.getByRole("radio", { name: /Gemini/ })).not.toBeChecked();
  });

  it("marks only the recommended tool and shows the reason", () => {
    render(
      <ToolChooser recommended="chatgpt">
        <p>이유 한 줄</p>
        <p>이유 두 줄</p>
      </ToolChooser>,
    );
    expect(screen.getAllByText("추천")).toHaveLength(1);
    expect(screen.getByRole("radio", { name: /ChatGPT.*추천/ })).toBeInTheDocument();
    expect(screen.getByText("이유 한 줄")).toBeInTheDocument();
  });

  it("shows no recommendation or reason when recommended is omitted", () => {
    render(
      <ToolChooser>
        <p>이유</p>
      </ToolChooser>,
    );
    expect(screen.queryByText("추천")).not.toBeInTheDocument();
    expect(screen.queryByText("이유")).not.toBeInTheDocument();
  });

  it("throws for an unknown recommended id", () => {
    const err = console.error;
    console.error = () => undefined;
    // @ts-expect-error invalid id on purpose
    expect(() => render(<ToolChooser recommended="llama" />)).toThrow(/recommended/);
    console.error = err;
  });

  it("makes ToolTabs open the chosen tool", () => {
    render(
      <>
        <ToolChooser />
        <ToolTabs>
          <ToolTab tool="chatgpt" verified="2026-12-07">
            A
          </ToolTab>
          <ToolTab tool="claude" verified="2026-12-07">
            B
          </ToolTab>
        </ToolTabs>
      </>,
    );
    fireEvent.click(screen.getByRole("radio", { name: /Claude/ }));
    expect(screen.getByRole("tab", { name: "Claude" })).toHaveAttribute("aria-selected", "true");
  });
});
