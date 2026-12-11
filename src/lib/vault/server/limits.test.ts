import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: vi.fn(async () => ({ ok: true, retryAfter: 0 })) }));

import { headers } from "next/headers";
import { rateLimit } from "@/lib/rate-limit";
import {
  checkTemplateResolveLimit,
  checkVaultLimit,
  templateLimitKey,
  VAULT_READ_LIMIT,
  VAULT_TEMPLATE_LIMIT,
  VAULT_UPDATE_LIMIT,
  VAULT_WRITE_LIMIT,
  vaultLimitKey,
} from "./limits";

beforeEach(() => vi.mocked(rateLimit).mockClear());

describe("보관함 요청 제한", () => {
  it("한도 값은 명세와 같다", () => {
    expect(VAULT_WRITE_LIMIT).toEqual({ limit: 120, windowMs: 600_000 });
    expect(VAULT_UPDATE_LIMIT).toEqual({ limit: 600, windowMs: 600_000 });
    expect(VAULT_READ_LIMIT).toEqual({ limit: 300, windowMs: 600_000 });
    expect(VAULT_TEMPLATE_LIMIT).toEqual({ limit: 60, windowMs: 600_000 });
  });

  it("회원 키는 읽기·쓰기·고치기가 다르다", () => {
    expect(vaultLimitKey("write", "u1")).toBe("vault:w:u1");
    expect(vaultLimitKey("update", "u1")).toBe("vault:u:u1");
    expect(vaultLimitKey("read", "u1")).toBe("vault:r:u1");
  });

  it("쓰기·읽기 확인은 맞는 키와 한도로 rateLimit을 부른다", async () => {
    await expect(checkVaultLimit("write", "u1")).resolves.toBe(true);
    expect(rateLimit).toHaveBeenCalledWith("vault:w:u1", VAULT_WRITE_LIMIT);
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: false, retryAfter: 5 });
    await expect(checkVaultLimit("read", "u1")).resolves.toBe(false);
    expect(rateLimit).toHaveBeenLastCalledWith("vault:r:u1", VAULT_READ_LIMIT);
  });

  it("고치기는 자기 키와 한도를 쓴다", async () => {
    await checkVaultLimit("update", "u1");
    expect(rateLimit).toHaveBeenCalledWith("vault:u:u1", VAULT_UPDATE_LIMIT);
  });

  it("hits만큼 세고, 하나라도 막히면 거기서 멈춘다", async () => {
    await expect(checkVaultLimit("write", "u1", 3)).resolves.toBe(true);
    expect(rateLimit).toHaveBeenCalledTimes(3);
    vi.mocked(rateLimit).mockClear();
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: true, retryAfter: 0 }).mockResolvedValueOnce({ ok: false, retryAfter: 9 });
    await expect(checkVaultLimit("write", "u1", 5)).resolves.toBe(false);
    expect(rateLimit).toHaveBeenCalledTimes(2);
  });

  it("템플릿 조회 키는 IP 해시만 쓴다", () => {
    const key = templateLimitKey("203.0.113.7, 10.0.0.1", null);
    expect(key).toMatch(/^vault:t:[0-9a-f]{64}$/);
    expect(key).not.toContain("203.0.113.7");
    expect(templateLimitKey(null, "198.51.100.2")).not.toBe(key);
    expect(templateLimitKey(null, null)).toMatch(/^vault:t:/);
  });

  it("템플릿 조회 확인은 헤더의 IP로 센다", async () => {
    vi.mocked(headers).mockResolvedValue(new Headers({ "x-forwarded-for": "203.0.113.7" }) as never);
    await expect(checkTemplateResolveLimit()).resolves.toBe(true);
    expect(rateLimit).toHaveBeenCalledWith(templateLimitKey("203.0.113.7", null), VAULT_TEMPLATE_LIMIT);
  });
});
