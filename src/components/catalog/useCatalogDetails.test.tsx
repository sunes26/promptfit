import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import type { CatalogCardData, CatalogDetails, CatalogSimilar } from "@/lib/catalog/view";
import { useCatalogDetails } from "./useCatalogDetails";

const details: CatalogDetails = {
  forWho: "누구",
  can: ["a"],
  steps: ["1", "2"],
  result: "r",
  before: [],
  firstPrompt: "p",
  firstHint: "h",
  check: null,
  updated: "2026-01-01",
};

const similar: CatalogSimilar[] = [{ slug: "s1", name: "비슷", subtitle: "sub", description: "d" }];

function item(slug: string): CatalogCardData {
  return { slug, details: null, detailsUrl: `/api/catalog/skills/${slug}` } as CatalogCardData;
}

function ok(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("useCatalogDetails", () => {
  it("fetches details for an open list item and merges them without mutating it", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ details, similar }));
    vi.stubGlobal("fetch", fetchMock);
    const input = item("a");
    const { result } = renderHook(() => useCatalogDetails(input, true));
    expect(result.current.item?.details).toBeNull();
    await waitFor(() => expect(result.current.item?.details).toEqual(details));
    expect(result.current.item?.similar).toEqual(similar);
    expect(fetchMock).toHaveBeenCalledWith("/api/catalog/skills/a", expect.objectContaining({ signal: expect.anything() }));
    expect(input.details).toBeNull();
    expect(input.similar).toBeUndefined();
  });

  it("does not fetch while closed or when details are already there", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderHook(() => useCatalogDetails(item("a"), false));
    renderHook(() => useCatalogDetails({ ...item("b"), details }, true));
    renderHook(() => useCatalogDetails({ ...item("c"), detailsUrl: null }, true));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("caches per slug and ignores a response for an item the user left", async () => {
    let resolveA: (r: Response) => void = () => {};
    const fetchMock = vi.fn((url: string) =>
      url.endsWith("/a")
        ? new Promise<Response>((res) => {
            resolveA = res;
          })
        : Promise.resolve(ok({ details: { ...details, result: "from b" } })),
    );
    vi.stubGlobal("fetch", fetchMock);
    const a = item("a");
    const b = item("b");
    const { result, rerender } = renderHook(({ it }) => useCatalogDetails(it, true), { initialProps: { it: a } });
    rerender({ it: b });
    await waitFor(() => expect(result.current.item?.details?.result).toBe("from b"));
    resolveA(ok({ details: { ...details, result: "from a" } }));
    rerender({ it: b });
    expect(result.current.item?.details?.result).toBe("from b");
    rerender({ it: a });
    // a를 다시 열면 새로 받아 온다(앞선 응답은 버려졌다)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    rerender({ it: b });
    rerender({ it: b });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("reports an error when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 404 })));
    const { result } = renderHook(() => useCatalogDetails(item("a"), true));
    await waitFor(() => expect(result.current.error).toBe(true));
    expect(result.current.item?.details).toBeNull();
  });

  it("falls back to an empty similar list when the response has none", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(ok({ details })));
    const { result } = renderHook(() => useCatalogDetails(item("a"), true));
    await waitFor(() => expect(result.current.item?.details).toEqual(details));
    expect(result.current.item?.similar).toEqual([]);
  });

  it("clears the error as soon as a retry for the same slug starts", async () => {
    let resolveRetry: (r: Response) => void = () => {};
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 500 }))
      .mockImplementationOnce(
        () =>
          new Promise<Response>((res) => {
            resolveRetry = res;
          }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const input = item("a");
    const { result, rerender } = renderHook(({ open }) => useCatalogDetails(input, open), {
      initialProps: { open: true },
    });
    await waitFor(() => expect(result.current.error).toBe(true));
    rerender({ open: false });
    rerender({ open: true });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    // 다시 받아 오는 동안에는 오류가 아니라 "불러오는 중"이어야 한다
    expect(result.current.error).toBe(false);
    resolveRetry(ok({ details, similar }));
    await waitFor(() => expect(result.current.item?.details).toEqual(details));
    expect(result.current.error).toBe(false);
  });
});
