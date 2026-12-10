import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

let query = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(query) }));

import { ConfirmPanel } from "./ConfirmPanel";

const TOKEN = "A".repeat(43);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ConfirmPanel", () => {
  it("does not confirm just by opening the link", () => {
    query = `t=${TOKEN}`;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<ConfirmPanel />);
    expect(screen.getByRole("heading", { name: "뉴스 브리핑 구독을 확인할까요?" })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("confirms on click", async () => {
    query = `t=${TOKEN}`;
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);
    render(<ConfirmPanel />);
    await userEvent.click(screen.getByRole("button", { name: "구독 확인하기" }));
    expect(await screen.findByRole("heading", { name: "구독을 확인했어요" })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith("/api/newsletter/confirm", expect.objectContaining({ body: JSON.stringify({ t: TOKEN }) }));
  });

  it("explains used or expired links", async () => {
    query = `t=${TOKEN}`;
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 400 })));
    render(<ConfirmPanel />);
    await userEvent.click(screen.getByRole("button", { name: "구독 확인하기" }));
    expect(await screen.findByRole("heading", { name: "링크를 확인할 수 없어요" })).toBeInTheDocument();
  });

  it("lets the user retry after a server error", async () => {
    query = `t=${TOKEN}`;
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    render(<ConfirmPanel />);
    await userEvent.click(screen.getByRole("button", { name: "구독 확인하기" }));
    expect(await screen.findByRole("heading", { name: "지금은 확인하지 못했어요" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "구독 확인하기" })).toBeInTheDocument();
  });

  it("rejects malformed links without calling the server", () => {
    query = "t=short";
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<ConfirmPanel />);
    expect(screen.getByRole("heading", { name: "링크를 확인할 수 없어요" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
