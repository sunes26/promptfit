import { describe, expect, it } from "vitest";
import { REAUTH_MAX_AGE_SEC, isRecentAuth, latestAuthTime } from "./withdraw";

const NOW = 1_800_000_000;

describe("latestAuthTime", () => {
  it("picks the newest timestamp among amr entries", () => {
    const amr = [
      { method: "password", timestamp: NOW - 900 },
      { method: "oauth", timestamp: NOW - 30 },
    ];
    expect(latestAuthTime(amr)).toBe(NOW - 30);
  });

  it("ignores string-form amr and malformed entries", () => {
    expect(latestAuthTime(["pwd"])).toBeNull();
    expect(latestAuthTime([{ method: "oauth" }, { timestamp: "1" }, null])).toBeNull();
    expect(latestAuthTime(undefined)).toBeNull();
    expect(latestAuthTime("x")).toBeNull();
  });
});

describe("isRecentAuth", () => {
  it("is true inside the window and false after it", () => {
    expect(isRecentAuth([{ method: "oauth", timestamp: NOW - 60 }], NOW)).toBe(true);
    expect(isRecentAuth([{ method: "oauth", timestamp: NOW - REAUTH_MAX_AGE_SEC }], NOW)).toBe(true);
    expect(isRecentAuth([{ method: "oauth", timestamp: NOW - REAUTH_MAX_AGE_SEC - 1 }], NOW)).toBe(false);
  });

  it("is false when there is no usable sign-in time", () => {
    expect(isRecentAuth(undefined, NOW)).toBe(false);
    expect(isRecentAuth([], NOW)).toBe(false);
  });

  it("does not accept sign-in times far in the future", () => {
    expect(isRecentAuth([{ method: "password", timestamp: NOW + 3600 }], NOW)).toBe(false);
  });
});
