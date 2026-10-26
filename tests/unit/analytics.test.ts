import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeParams, track } from "@/lib/analytics";

describe("sanitizeParams", () => {
  it("drops keys that look like personal data", () => {
    const result = sanitizeParams({
      email: "a@b.com",
      user_nickname: "펜",
      displayName: "홍길동",
      phone_number: "010",
      lesson: "intro-01",
      score: 3,
    });
    expect(result).toEqual({ lesson: "intro-01", score: 3 });
  });

  it("truncates long strings to 100 characters", () => {
    const result = sanitizeParams({ query: "가".repeat(250), short: "ok" });
    expect(result.query).toHaveLength(100);
    expect(result.short).toBe("ok");
  });

  it("does not mutate the input", () => {
    const input = { email: "a@b.com", tool: "claude" };
    sanitizeParams(input);
    expect(input).toEqual({ email: "a@b.com", tool: "claude" });
  });
});

describe("track", () => {
  afterEach(() => {
    delete window.gtag;
  });

  it("is a no-op when gtag is missing", () => {
    expect(() => track("prompt_copy", { slug: "x" })).not.toThrow();
  });

  it("sends a sanitized event through gtag", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    track("search", { query: "a".repeat(150), email: "a@b.com", results: 4 });
    expect(gtag).toHaveBeenCalledTimes(1);
    const [command, name, params] = gtag.mock.calls[0] as [string, string, Record<string, unknown>];
    expect(command).toBe("event");
    expect(name).toBe("search");
    expect(params).toEqual({ query: "a".repeat(100), results: 4 });
  });

  it("sends the event without params when none are given", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    track("sign_up");
    expect(gtag).toHaveBeenCalledWith("event", "sign_up", undefined);
  });
});
