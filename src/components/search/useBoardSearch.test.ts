import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BOARD_SEARCH_DELAY_MS, useBoardSearch } from "./useBoardSearch";

const ITEM = {
  id: 1,
  href: "/board/1",
  category: "질문",
  title: "회의록",
  snippet: "회의록",
  author: "새내기",
  commentCount: 1,
  date: "12.06",
};

const fetchMock = vi.fn();

function ok(body: unknown) {
  return Promise.resolve({ ok: true, json: () => Promise.resolve(body) });
}

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function flush() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(BOARD_SEARCH_DELAY_MS);
  });
}

describe("useBoardSearch", () => {
  it("검색어가 없으면 부르지 않고 idle", async () => {
    const { result } = renderHook(() => useBoardSearch(""));
    await flush();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
  });

  it("입력이 멈춘 뒤 한 번 부르고 결과를 담는다", async () => {
    fetchMock.mockReturnValue(ok({ total: 4, items: [ITEM] }));
    const { result } = renderHook(() => useBoardSearch("회의록"));
    expect(result.current.status).toBe("loading");
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/search/board?q=%ED%9A%8C%EC%9D%98%EB%A1%9D");
    expect(result.current).toEqual({ status: "ready", total: 4, items: [ITEM] });
  });

  it("검색어를 서버와 같은 규칙으로 줄여 보낸다", async () => {
    fetchMock.mockReturnValue(ok({ total: 0, items: [] }));
    renderHook(() => useBoardSearch(`${"가".repeat(70)}`));
    await flush();
    const sent = new URL(fetchMock.mock.calls[0][0], "https://x.test").searchParams.get("q");
    expect(sent).toHaveLength(50);
  });

  it("빠르게 바뀌면 마지막 검색어만 부른다", async () => {
    fetchMock.mockReturnValue(ok({ total: 0, items: [] }));
    const { rerender } = renderHook(({ q }) => useBoardSearch(q), { initialProps: { q: "회" } });
    rerender({ q: "회의" });
    rerender({ q: "회의록" });
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain(encodeURIComponent("회의록"));
  });

  it("서버가 실패(503·429)하면 unavailable", async () => {
    fetchMock.mockReturnValue(Promise.resolve({ ok: false, json: () => Promise.resolve({}) }));
    const { result } = renderHook(() => useBoardSearch("회의록"));
    await flush();
    expect(result.current.status).toBe("unavailable");
  });

  it("응답 모양이 틀리거나 네트워크가 끊기면 unavailable", async () => {
    fetchMock.mockReturnValueOnce(ok({ total: "x" }));
    const first = renderHook(() => useBoardSearch("회의록"));
    await flush();
    expect(first.result.current.status).toBe("unavailable");

    fetchMock.mockImplementationOnce(() => Promise.reject(new TypeError("offline")));
    const second = renderHook(() => useBoardSearch("요약"));
    await flush();
    expect(second.result.current.status).toBe("unavailable");
  });

  it("앞 요청이 늦게 와도 뒤 검색어의 결과를 덮어쓰지 않는다", async () => {
    let resolveFirst: (v: unknown) => void = () => {};
    fetchMock
      .mockReturnValueOnce(new Promise((r) => (resolveFirst = r)))
      .mockReturnValueOnce(ok({ total: 2, items: [ITEM] }));
    const { result, rerender } = renderHook(({ q }) => useBoardSearch(q), { initialProps: { q: "회의" } });
    await flush();
    rerender({ q: "회의록" });
    await flush();
    await act(async () => {
      resolveFirst({ ok: true, json: () => Promise.resolve({ total: 99, items: [] }) });
    });
    expect(result.current).toMatchObject({ status: "ready", total: 2 });
    const firstSignal = fetchMock.mock.calls[0][1].signal as AbortSignal;
    expect(firstSignal.aborted).toBe(true);
  });
});
