// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { allowMemoryInbox } from "@/lib/inbox-storage-mode";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => null }));

import { saveContactMessage, getSavedContactMessages, clearSavedContactMessages } from "@/lib/contact";

const env = (o: Record<string, string>) => o as unknown as NodeJS.ProcessEnv;

describe("allowMemoryInbox", () => {
  it("개발·테스트에서는 허용한다", () => {
    expect(allowMemoryInbox(env({ NODE_ENV: "development" }))).toBe(true);
    expect(allowMemoryInbox(env({ NODE_ENV: "test" }))).toBe(true);
  });
  it("운영에서 플래그가 없으면 거부한다", () => {
    expect(allowMemoryInbox(env({ NODE_ENV: "production" }))).toBe(false);
    expect(allowMemoryInbox(env({ NODE_ENV: "production", E2E_INBOX_MEMORY: "0" }))).toBe(false);
  });
  it("운영에서 E2E_INBOX_MEMORY=1이면 허용한다", () => {
    expect(allowMemoryInbox(env({ NODE_ENV: "production", E2E_INBOX_MEMORY: "1" }))).toBe(true);
  });
  it("플래그가 켜져 있어도 VERCEL이 설정돼 있으면 거부한다", () => {
    expect(allowMemoryInbox(env({ NODE_ENV: "production", E2E_INBOX_MEMORY: "1", VERCEL: "1" }))).toBe(false);
  });
});

describe("접수 저장(서비스 키 없음, 운영 빌드)", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    clearSavedContactMessages();
  });
  const msg = { category: "other", body: "내용입니다 확인" } as const;

  it("플래그 off → 실패한다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(saveContactMessage(msg)).rejects.toThrow();
  });
  it("플래그 on → 메모리에 저장한다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("E2E_INBOX_MEMORY", "1");
    await saveContactMessage(msg);
    expect(getSavedContactMessages()).toHaveLength(1);
  });
  it("플래그 on + VERCEL → 실패한다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("E2E_INBOX_MEMORY", "1");
    vi.stubEnv("VERCEL", "1");
    await expect(saveContactMessage(msg)).rejects.toThrow();
  });
});
