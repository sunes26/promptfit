import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  member: null as null | { id: string; nickname: string; isStaff: boolean },
  rpc: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/components/layout/AuthSession", () => ({ useAuthSession: () => ({ member: mocks.member, logout: vi.fn() }) }));
vi.mock("@/lib/me/useAccount", () => ({
  loadBrowserClient: async () => ({
    rpc: mocks.rpc,
    from: () => ({ update: (patch: unknown) => ({ eq: (col: string, v: unknown) => mocks.update(patch, col, v) }) }),
  }),
}));

import { SubscribeBand } from "./SubscribeBand";
import { SUBSCRIBE_COPY as COPY } from "./subscribe-copy";

beforeEach(() => {
  mocks.member = null;
  mocks.rpc.mockResolvedValue({ data: [{ notify_news: false }], error: null });
  mocks.update.mockResolvedValue({ error: null });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SubscribeBand · guest", () => {
  it("shows honest copy: no subscriber count, ad notice and privacy link", () => {
    render(<SubscribeBand />);
    expect(screen.getByRole("heading", { name: COPY.title })).toBeInTheDocument();
    expect(screen.queryByText(/명의/)).toBeNull();
    expect(screen.getByText(/\(광고\) 뉴스 브리핑 메일을 받는 데 동의/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: COPY.privacyLink })).toHaveAttribute("href", "/privacy");
  });

  it("keeps the honeypot out of reach (no tab stop, hidden from assistive tech)", () => {
    const { container } = render(<SubscribeBand />);
    const trap = container.querySelector<HTMLInputElement>('input[name="website"]');
    expect(trap).not.toBeNull();
    expect(trap?.tabIndex).toBe(-1);
    expect(trap?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("checks the address before sending", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<SubscribeBand />);
    await userEvent.type(screen.getByLabelText(COPY.emailLabel), "nope");
    await userEvent.click(screen.getByRole("button", { name: COPY.submit }));
    expect(await screen.findByRole("alert")).toHaveTextContent(COPY.invalidEmail);
    expect(screen.getByLabelText(COPY.emailLabel)).toHaveAttribute("aria-invalid", "true");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the address with the empty honeypot and shows the check-your-inbox state", async () => {
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ success: true }), { status: 202 }));
    vi.stubGlobal("fetch", fetchSpy);
    render(<SubscribeBand />);
    await userEvent.type(screen.getByLabelText(COPY.emailLabel), "me@example.com");
    await userEvent.click(screen.getByRole("button", { name: COPY.submit }));
    expect(await screen.findByText(COPY.sentTitle)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/newsletter/subscribe",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ email: "me@example.com", website: "" }) }),
    );
    await userEvent.click(screen.getByRole("button", { name: COPY.again }));
    expect(screen.getByLabelText(COPY.emailLabel)).toHaveValue("");
  });

  it("shows the server's message when it refuses", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ success: false, error: { message: "요청이 너무 많아요." } }), { status: 429 })));
    render(<SubscribeBand />);
    await userEvent.type(screen.getByLabelText(COPY.emailLabel), "me@example.com");
    await userEvent.click(screen.getByRole("button", { name: COPY.submit }));
    expect(await screen.findByRole("alert")).toHaveTextContent("요청이 너무 많아요.");
  });

  it("falls back to a fixed message on network failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    render(<SubscribeBand />);
    await userEvent.type(screen.getByLabelText(COPY.emailLabel), "me@example.com");
    await userEvent.click(screen.getByRole("button", { name: COPY.submit }));
    expect(await screen.findByRole("alert")).toHaveTextContent(COPY.failed);
  });
});

describe("SubscribeBand · member", () => {
  beforeEach(() => {
    mocks.member = { id: "user-1", nickname: "회원", isStaff: false };
  });

  it("asks no email and turns notify_news on for the signed-in account", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<SubscribeBand />);
    expect(screen.queryByLabelText(COPY.emailLabel)).toBeNull();
    const button = await screen.findByRole("button", { name: COPY.memberButton });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);
    expect(await screen.findByText(COPY.memberOnTitle)).toBeInTheDocument();
    expect(mocks.update).toHaveBeenCalledWith({ notify_news: true }, "id", "user-1");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("just says so when it is already on", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ notify_news: true }], error: null });
    render(<SubscribeBand />);
    expect(await screen.findByText(COPY.memberOnTitle)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: COPY.settingsLink })).toHaveAttribute("href", "/me/settings");
  });

  it("reports a failed save", async () => {
    mocks.update.mockResolvedValue({ error: { code: "42501" } });
    render(<SubscribeBand />);
    const button = await screen.findByRole("button", { name: COPY.memberButton });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent(COPY.failed);
  });
});
