import { afterEach, describe, expect, it, vi } from "vitest";
import { readSupabaseEnv, requireSupabaseEnv } from "@/lib/supabase/env";
import { checkSupabaseHealth } from "@/lib/supabase/health";

const URL_VAR = "NEXT_PUBLIC_SUPABASE_URL";
const KEY_VAR = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";
const VALID_URL = "https://abcdefghijklmnop.supabase.co";
const VALID_KEY = "sb_publishable_test_key_1234567890";

describe("readSupabaseEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns null when variables are missing", () => {
    vi.stubEnv(URL_VAR, undefined);
    vi.stubEnv(KEY_VAR, undefined);
    expect(readSupabaseEnv()).toBeNull();
  });

  it("returns values when both are valid", () => {
    vi.stubEnv(URL_VAR, VALID_URL);
    vi.stubEnv(KEY_VAR, VALID_KEY);
    expect(readSupabaseEnv()).toEqual({ url: VALID_URL, publishableKey: VALID_KEY });
  });

  it.each(["not-a-url", "http://example.com", ""])("rejects url %j", (url) => {
    vi.stubEnv(URL_VAR, url);
    vi.stubEnv(KEY_VAR, VALID_KEY);
    expect(readSupabaseEnv()).toBeNull();
  });

  it("rejects a too-short key", () => {
    vi.stubEnv(URL_VAR, VALID_URL);
    vi.stubEnv(KEY_VAR, "short");
    expect(readSupabaseEnv()).toBeNull();
  });

  it.each(["http://127.0.0.1:54321", "https://a.co"])("accepts url %j", (url) => {
    vi.stubEnv(URL_VAR, url);
    vi.stubEnv(KEY_VAR, VALID_KEY);
    expect(readSupabaseEnv()).toEqual({ url, publishableKey: VALID_KEY });
  });

  it.each(["https://", "https:// bad host", "http://localhost:54321", "ftp://abc.supabase.co"])("rejects url %j", (url) => {
    vi.stubEnv(URL_VAR, url);
    vi.stubEnv(KEY_VAR, VALID_KEY);
    expect(readSupabaseEnv()).toBeNull();
  });

  it("key length boundary is 20", () => {
    vi.stubEnv(URL_VAR, VALID_URL);
    vi.stubEnv(KEY_VAR, "a".repeat(19));
    expect(readSupabaseEnv()).toBeNull();
    vi.stubEnv(KEY_VAR, "a".repeat(20));
    expect(readSupabaseEnv()).not.toBeNull();
  });

  it("returns null when only one variable is set", () => {
    vi.stubEnv(URL_VAR, VALID_URL);
    vi.stubEnv(KEY_VAR, undefined);
    expect(readSupabaseEnv()).toBeNull();
  });

  it("requireSupabaseEnv returns the values when valid", () => {
    vi.stubEnv(URL_VAR, VALID_URL);
    vi.stubEnv(KEY_VAR, VALID_KEY);
    expect(requireSupabaseEnv()).toEqual({ url: VALID_URL, publishableKey: VALID_KEY });
  });

  it("requireSupabaseEnv throws a helpful error when missing", () => {
    vi.stubEnv(URL_VAR, undefined);
    vi.stubEnv(KEY_VAR, undefined);
    expect(() => requireSupabaseEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});

describe("checkSupabaseHealth", () => {
  const env = { url: VALID_URL, publishableKey: VALID_KEY };

  it("is not_configured without env and does not call fetch", async () => {
    const fetchImpl = vi.fn();
    await expect(checkSupabaseHealth(null, fetchImpl)).resolves.toBe("not_configured");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("is ok when the auth health endpoint answers 200", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    await expect(checkSupabaseHealth(env, fetchImpl)).resolves.toBe("ok");
    expect(fetchImpl).toHaveBeenCalledWith(
      `${VALID_URL}/auth/v1/health`,
      expect.objectContaining({ headers: { apikey: VALID_KEY } }),
    );
  });

  it("is error when the endpoint rejects the key", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    await expect(checkSupabaseHealth(env, fetchImpl)).resolves.toBe("error");
  });

  it("is error when the network fails", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("offline"));
    await expect(checkSupabaseHealth(env, fetchImpl)).resolves.toBe("error");
  });
});
