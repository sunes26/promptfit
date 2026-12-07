import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PREFS_STORAGE_KEY, prefsStore } from "@/lib/prefs/store";
import { ToolChooser } from "./ToolChooser";
import { ToolTab, ToolTabs } from "./ToolTabs";

describe("tool_select 계측", () => {
  const gtag = vi.fn();

  beforeEach(() => {
    gtag.mockClear();
    window.gtag = gtag;
    window.localStorage.clear();
    prefsStore.invalidate();
  });

  afterEach(() => {
    delete window.gtag;
  });

  it("선택 화면에서 도구를 고르면 한 번 보낸다", () => {
    render(<ToolChooser />);
    fireEvent.click(screen.getByRole("radio", { name: /Claude/ }));
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "tool_select", { tool: "claude", source: "chooser" });
  });

  it("도구 탭을 눌러 바꾸면 보내고, 이미 고른 탭을 다시 눌러도 또 보내지 않는다", () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tool: "chatgpt" }));
    prefsStore.invalidate();
    render(
      <ToolTabs>
        <ToolTab tool="chatgpt" verified="2026-12-07">
          ChatGPT 방법
        </ToolTab>
        <ToolTab tool="claude" verified="2026-12-07">
          Claude 방법
        </ToolTab>
      </ToolTabs>,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Claude" }));
    expect(gtag).toHaveBeenCalledWith("event", "tool_select", { tool: "claude", source: "tabs" });
    gtag.mockClear();
    fireEvent.click(screen.getByRole("tab", { name: "Claude" }));
    expect(gtag).not.toHaveBeenCalled();
  });
});
