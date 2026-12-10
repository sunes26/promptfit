import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ViewTracker } from "./ViewTracker";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ViewTracker", () => {
  it("마운트할 때 한 번만 조회수 API를 POST로 부르고 아무것도 그리지 않는다", () => {
    const { container, rerender } = render(<ViewTracker postId={7} />);
    rerender(<ViewTracker postId={7} />);
    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/board/7/view", expect.objectContaining({ method: "POST", keepalive: true }));
  });

  it("글이 바뀌면 그 글의 조회수를 다시 올린다", () => {
    const { rerender } = render(<ViewTracker postId={7} />);
    rerender(<ViewTracker postId={8} />);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/board/8/view", expect.anything());
  });

  it("요청이 실패해도 조용히 넘어간다", async () => {
    fetchMock.mockReturnValue(Promise.reject(new Error("fail")));
    expect(() => render(<ViewTracker postId={8} />)).not.toThrow();
    await Promise.resolve();
  });
});
