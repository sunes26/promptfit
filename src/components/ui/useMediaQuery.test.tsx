import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useMediaQuery } from "./useMediaQuery";

function Probe() {
  return <p>{useMediaQuery("(max-width: 559px)") ? "narrow" : "wide"}</p>;
}

function stubMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  const mql = {
    get matches() {
      return matches;
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => mql),
  );
  return {
    set(next: boolean) {
      matches = next;
      listeners.forEach((fn) => fn());
    },
    listenerCount: () => listeners.size,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useMediaQuery", () => {
  it("is false on the server", () => {
    stubMatchMedia(true);
    expect(renderToString(<Probe />)).toContain("wide");
  });

  it("is false when matchMedia does not exist", () => {
    render(<Probe />);
    expect(screen.getByText("wide")).toBeInTheDocument();
  });

  it("follows the query and unsubscribes on unmount", () => {
    const media = stubMatchMedia(true);
    const { unmount } = render(<Probe />);
    expect(screen.getByText("narrow")).toBeInTheDocument();
    act(() => media.set(false));
    expect(screen.getByText("wide")).toBeInTheDocument();
    unmount();
    expect(media.listenerCount()).toBe(0);
  });
});
