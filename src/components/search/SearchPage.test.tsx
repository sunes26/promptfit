import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let urlQuery = "";
vi.mock("next/navigation", () => ({
  usePathname: () => "/search",
  useSearchParams: () => new URLSearchParams(urlQuery ? { q: urlQuery } : {}),
}));
const preload = vi.fn();
vi.mock("react-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-dom")>()),
  preload: (...args: unknown[]) => preload(...args),
}));

import { SearchPage } from "./SearchPage";

const fetchMock = vi.fn();

beforeEach(() => {
  urlQuery = "";
  fetchMock.mockReset();
  fetchMock.mockReturnValue(new Promise(() => {}));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SearchPage", () => {
  it("화면이 그려지면 검색 인덱스를 받기 시작한다(서버 preload 힌트 없이)", async () => {
    await act(async () => {
      render(<SearchPage />);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/search-index.json");
    expect(preload).not.toHaveBeenCalled();
  });

  it("검색어가 없으면 data-search-active=false이고 안내 화면을 자기 안에 그리지 않는다", async () => {
    const { container } = render(<SearchPage />);
    expect(container.querySelector("[data-search-active]")).toHaveAttribute("data-search-active", "false");
    expect(screen.queryByRole("heading", { name: "많이 찾는 말" })).not.toBeInTheDocument();
  });

  it("주소에 검색어가 있으면 data-search-active=true이다(안내 화면을 숨기는 신호)", async () => {
    urlQuery = "회의록";
    const { container } = render(<SearchPage />);
    expect(container.querySelector("[data-search-active]")).toHaveAttribute("data-search-active", "true");
    expect(screen.getByRole("status")).toHaveTextContent("검색 중이에요.");
  });
});
