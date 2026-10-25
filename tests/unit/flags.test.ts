import { afterEach, describe, expect, it, vi } from "vitest";
import { isEnabled, type Flag } from "@/lib/flags";

const FLAGS: ReadonlyArray<readonly [Flag, string]> = [
  ["KAKAO_LOGIN", "NEXT_PUBLIC_FLAG_KAKAO_LOGIN"],
  ["COMMUNITY", "NEXT_PUBLIC_FLAG_COMMUNITY"],
  ["ADS", "NEXT_PUBLIC_FLAG_ADS"],
  ["VIDEO", "NEXT_PUBLIC_FLAG_VIDEO"],
];

describe("isEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(FLAGS)("%s is off by default", (flag, envName) => {
    vi.stubEnv(envName, undefined);
    expect(isEnabled(flag)).toBe(false);
  });

  it.each(FLAGS)("%s turns on only when its env var is '1'", (flag, envName) => {
    vi.stubEnv(envName, "1");
    expect(isEnabled(flag)).toBe(true);
  });

  it.each(["0", "true", "", "yes", " 1"])("treats %j as off", (value) => {
    vi.stubEnv("NEXT_PUBLIC_FLAG_ADS", value);
    expect(isEnabled("ADS")).toBe(false);
  });

  it("does not leak one flag into another", () => {
    for (const [, envName] of FLAGS) vi.stubEnv(envName, undefined);
    vi.stubEnv("NEXT_PUBLIC_FLAG_VIDEO", "1");
    expect(isEnabled("VIDEO")).toBe(true);
    expect(isEnabled("ADS")).toBe(false);
    expect(isEnabled("COMMUNITY")).toBe(false);
    expect(isEnabled("KAKAO_LOGIN")).toBe(false);
  });
});
