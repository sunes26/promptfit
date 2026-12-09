import { afterEach, describe, expect, it, vi } from "vitest";
import { getBoardRepository } from "./index";

const URL_KEY = "NEXT_PUBLIC_SUPABASE_URL";
const PUBLISHABLE_KEY = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";

afterEach(() => vi.unstubAllEnvs());

describe("getBoardRepository", () => {
  it("Supabase 환경 변수가 없으면 시드 저장소", () => {
    vi.stubEnv(URL_KEY, "");
    vi.stubEnv(PUBLISHABLE_KEY, "");
    expect(getBoardRepository().kind).toBe("seed");
  });

  it("형식이 틀린 값도 시드로 떨어진다", () => {
    vi.stubEnv(URL_KEY, "http://example.com");
    vi.stubEnv(PUBLISHABLE_KEY, "short");
    expect(getBoardRepository().kind).toBe("seed");
  });

  it("환경 변수가 있으면 Supabase 저장소(클라이언트는 호출 전까지 만들지 않는다)", () => {
    vi.stubEnv(URL_KEY, "https://abcdefgh.supabase.co");
    vi.stubEnv(PUBLISHABLE_KEY, "sb_publishable_abcdefghijklmnopqrstuvwxyz");
    expect(getBoardRepository().kind).toBe("supabase");
  });
});
