import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

let query = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(query) }));

import { UnsubscribePanel } from "./UnsubscribePanel";

const VALID = "u=00000000-0000-4000-8000-000000000001&k=news&s=" + "a".repeat(32);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("UnsubscribePanel", () => {
  it("asks before turning anything off", () => {
    query = VALID;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<UnsubscribePanel />);
    expect(screen.getByRole("heading", { name: "뉴스 브리핑 메일을 그만 받을까요?" })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("turns the mail off on click and confirms", async () => {
    query = VALID;
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);
    render(<UnsubscribePanel />);
    await userEvent.click(screen.getByRole("button", { name: "수신 거부하기" }));
    expect(await screen.findByRole("heading", { name: "뉴스 브리핑 메일을 껐어요" })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith("/api/unsubscribe", expect.objectContaining({ method: "POST" }));
  });

  it("shows the invalid-link state for broken links and rejected signatures", async () => {
    query = "k=news";
    vi.stubGlobal("fetch", vi.fn());
    const { unmount } = render(<UnsubscribePanel />);
    expect(screen.getByRole("heading", { name: "링크를 확인할 수 없어요" })).toBeInTheDocument();
    unmount();

    query = VALID;
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 400 })));
    render(<UnsubscribePanel />);
    await userEvent.click(screen.getByRole("button", { name: "수신 거부하기" }));
    expect(await screen.findByRole("heading", { name: "링크를 확인할 수 없어요" })).toBeInTheDocument();
  });

  it("handles guest newsletter links: deletes the subscription and points to /news, not settings", async () => {
    query = "u=00000000-0000-4000-8000-000000000009&k=newsletter&s=" + "a".repeat(32);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 })));
    render(<UnsubscribePanel />);
    expect(screen.getByText(/구독 정보\(이메일 주소\)도 지워요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "최신소식으로 가기 →" })).toHaveAttribute("href", "/news");
    await userEvent.click(screen.getByRole("button", { name: "수신 거부하기" }));
    expect(await screen.findByRole("heading", { name: "뉴스 브리핑 메일을 껐어요" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /알림 설정/ })).toBeNull();
  });
});
