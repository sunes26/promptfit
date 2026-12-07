import { act, render, renderHook, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { usePrefs, useToolPref } from "./hooks";
import { PREFS_STORAGE_KEY, prefsStore } from "./store";

function Probe() {
  return <span data-testid="tool">{useToolPref() ?? "none"}</span>;
}

describe("usePrefs / useToolPref", () => {
  beforeEach(() => {
    window.localStorage.clear();
    prefsStore.invalidate();
  });

  it("renders the empty state on the server even if a value is stored", () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tool: "claude" }));
    prefsStore.invalidate();
    expect(renderToString(<Probe />)).toContain("none");
  });

  it("returns the stored value on the client", () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tool: "claude" }));
    prefsStore.invalidate();
    render(<Probe />);
    expect(screen.getByTestId("tool")).toHaveTextContent("claude");
  });

  it("re-renders when the store changes", () => {
    const { result } = renderHook(() => usePrefs());
    expect(result.current.tool).toBeUndefined();
    act(() => prefsStore.setTool("gemini"));
    expect(result.current.tool).toBe("gemini");
  });
});
