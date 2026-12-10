// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ctx: vi.fn(),
  request: vi.fn(),
  send: vi.fn(),
  report: vi.fn(),
  open: vi.fn(),
  limitCalls: [] as Array<{ key: string; failClosed: boolean | undefined }>,
}));

vi.mock("@/lib/email/server", () => ({ createEmailContext: mocks.ctx }));
vi.mock("@/lib/email/subscribers", async (orig) => ({
  ...(await orig<typeof import("@/lib/email/subscribers")>()),
  requestSubscription: mocks.request,
}));
vi.mock("@/lib/email/newsletter", () => ({
  currentNewsletterEnv: () => ({}),
  isNewsletterSignupOpen: mocks.open,
  sendConfirmEmail: mocks.send,
}));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.report }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => null }));
// 테스트에는 공유 저장소가 없다: 실제 메모리 경로로 세되, 라우트가 failClosed를 넘기는지는 따로 기록한다.
vi.mock("@/lib/rate-limit", async (orig) => {
  const real = await orig<typeof import("@/lib/rate-limit")>();
  return {
    ...real,
    rateLimit: (key: string, opts: import("@/lib/rate-limit").RateLimitOptions) => {
      mocks.limitCalls.push({ key, failClosed: opts.failClosed });
      return real.rateLimit(key, { ...opts, failClosed: false });
    },
  };
});

import { resetRateLimit } from "@/lib/rate-limit";
import { POST } from "./route";

function post(body: unknown, ip = "203.0.113.9"): Promise<Response> {
  return POST(
    new Request("http://localhost/api/newsletter/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetRateLimit();
  vi.clearAllMocks();
  mocks.limitCalls.length = 0;
  mocks.ctx.mockReturnValue({ db: {}, config: { mode: "dry_run" } });
  mocks.open.mockReturnValue(true);
  mocks.request.mockResolvedValue({ action: "confirm", subscriberId: "sub-1", token: "t".repeat(43) });
  mocks.send.mockResolvedValue({ sent: 0, dryRun: 1, failed: 0, duplicate: 0 });
});

describe("POST /api/newsletter/subscribe", () => {
  it("normalizes the address and sends a confirmation mail", async () => {
    const res = await post({ email: "  Me@Example.com ", website: "" });
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ success: true });
    expect(mocks.request).toHaveBeenCalledWith({}, "me@example.com");
    expect(mocks.send).toHaveBeenCalledWith(expect.anything(), { subscriberId: "sub-1", email: "me@example.com", token: "t".repeat(43) });
  });

  it("answers the same for an already-confirmed address without mailing", async () => {
    const first = await (await post({ email: "a@example.com" })).json();
    mocks.request.mockResolvedValue({ action: "already" });
    const res = await post({ email: "b@example.com" });
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual(first);
    expect(mocks.send).toHaveBeenCalledTimes(1);
  });

  it("silently drops bots that fill the honeypot", async () => {
    const res = await post({ email: "bot@example.com", website: "https://spam.example" });
    expect(res.status).toBe(202);
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("rejects malformed input", async () => {
    expect((await post({ email: "nope" })).status).toBe(400);
    expect((await post("{not json")).status).toBe(400);
    expect((await post([1, 2])).status).toBe(400);
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("is closed while mail cannot really be sent", async () => {
    mocks.open.mockReturnValue(false);
    expect((await post({ email: "a@example.com" })).status).toBe(503);
    mocks.ctx.mockReturnValue(null);
    mocks.open.mockReturnValue(true);
    expect((await post({ email: "a@example.com" })).status).toBe(503);
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("limits one address to 3 requests a day across IPs", async () => {
    for (let i = 0; i < 3; i += 1) expect((await post({ email: "same@example.com" }, `198.51.100.${i}`)).status).toBe(202);
    const res = await post({ email: "same@example.com" }, "198.51.100.9");
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
  });

  it("counts +tag and Gmail dot variants as one mailbox", async () => {
    const variants = ["Kim.Lee+a@gmail.com", "kimlee+b@googlemail.com", "k.i.m.lee@gmail.com"];
    for (const [i, email] of variants.entries()) expect((await post({ email }, `198.51.100.${i}`)).status).toBe(202);
    expect((await post({ email: "kimlee@gmail.com" }, "198.51.100.9")).status).toBe(429);
  });

  it("caps confirm mails site-wide per hour", async () => {
    for (let i = 0; i < 60; i += 1) expect((await post({ email: `g${i}@example.com` }, `192.0.2.${i}`)).status).toBe(202);
    expect((await post({ email: "g99@example.com" }, "192.0.2.200")).status).toBe(429);
  });

  it("asks every limit to fail closed when the shared store is down", async () => {
    await post({ email: "a@example.com" });
    expect(mocks.limitCalls.map((c) => c.key.split(":")[1])).toEqual(["ip", "email", "global"]);
    expect(mocks.limitCalls.every((c) => c.failClosed === true)).toBe(true);
  });

  it("limits one IP to 5 requests per 10 minutes", async () => {
    for (let i = 0; i < 5; i += 1) await post({ email: `u${i}@example.com` });
    expect((await post({ email: "u9@example.com" })).status).toBe(429);
  });

  it("reports server errors without leaking details", async () => {
    mocks.request.mockRejectedValue(new Error("db down"));
    const res = await post({ email: "a@example.com" });
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("db down");
    expect(mocks.report).toHaveBeenCalledTimes(1);
  });
});
