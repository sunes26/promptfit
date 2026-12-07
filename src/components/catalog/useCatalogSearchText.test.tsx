import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useCatalogSearchText } from "./useCatalogSearchText";

const URL = "/api/catalog/search/skills";

function ok(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("useCatalogSearchText", () => {
  it("stays idle and does not fetch until warmUp() is called", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useCatalogSearchText(URL));
    expect(result.current.status).toBe("idle");
    expect(result.current.texts).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches once however many times warmUp() is called", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ a: "회의록", b: "번역" }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useCatalogSearchText(URL));
    act(() => {
      result.current.warmUp();
      result.current.warmUp();
    });
    expect(result.current.status).toBe("loading");
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.warmUp());
    expect(result.current.texts).toEqual({ a: "회의록", b: "번역" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(URL, expect.objectContaining({ signal: expect.anything() }));
  });

  it("does nothing without a url (connectors)", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useCatalogSearchText(undefined));
    act(() => result.current.warmUp());
    act(() => result.current.loadOnInput());
    expect(result.current.status).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports an error on a failed response and keeps texts empty", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));
    const { result } = renderHook(() => useCatalogSearchText(URL));
    act(() => result.current.warmUp());
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.texts).toEqual({});
  });

  it("loadOnInput fetches on the first keystroke when nothing was requested yet", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ a: "x" }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useCatalogSearchText(URL));
    act(() => result.current.loadOnInput());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.loadOnInput());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not fetch again on keystrokes after a failure", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderHook(() => useCatalogSearchText(URL));
    act(() => result.current.warmUp());
    await waitFor(() => expect(result.current.status).toBe("error"));
    act(() => {
      result.current.loadOnInput();
      result.current.loadOnInput();
      result.current.loadOnInput();
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("error");
  });

  describe("retry on focus after an error", () => {
    afterEach(() => vi.useRealTimers());

    async function failOnce(fetchMock: ReturnType<typeof vi.fn>) {
      vi.stubGlobal("fetch", fetchMock);
      const hook = renderHook(() => useCatalogSearchText(URL));
      act(() => hook.result.current.warmUp());
      await waitFor(() => expect(hook.result.current.status).toBe("error"));
      return hook;
    }

    it("ignores a focus within 10 seconds of the last attempt", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 500 }));
      const { result } = await failOnce(fetchMock);
      vi.advanceTimersByTime(9_999);
      act(() => result.current.warmUp());
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(result.current.status).toBe("error");
    });

    it("retries once on a focus after 10 seconds and recovers", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response("{}", { status: 500 }))
        .mockResolvedValueOnce(ok({ a: "x" }));
      const { result } = await failOnce(fetchMock);
      vi.advanceTimersByTime(10_000);
      act(() => result.current.warmUp());
      await waitFor(() => expect(result.current.status).toBe("ready"));
      expect(result.current.texts).toEqual({ a: "x" });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("keeps the 10 second gap between repeated failed retries", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 500 }));
      const { result } = await failOnce(fetchMock);
      vi.advanceTimersByTime(10_000);
      act(() => result.current.warmUp());
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(result.current.status).toBe("error"));
      vi.advanceTimersByTime(5_000);
      act(() => result.current.warmUp());
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  it("rejects a body that is not a map of strings", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ok(["nope"])));
    const { result } = renderHook(() => useCatalogSearchText(URL));
    act(() => result.current.warmUp());
    await waitFor(() => expect(result.current.status).toBe("error"));
  });

  it("aborts the request on unmount and does not update state", async () => {
    let signal: AbortSignal | undefined;
    const fetchMock = vi.fn((_: string, init: RequestInit) => {
      signal = init.signal as AbortSignal;
      return new Promise<Response>(() => {});
    });
    vi.stubGlobal("fetch", fetchMock);
    const { result, unmount } = renderHook(() => useCatalogSearchText(URL));
    act(() => result.current.warmUp());
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });
});
