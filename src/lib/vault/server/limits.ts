import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { rateLimit } from "@/lib/rate-limit";

/** 10분 창 요청 한도. 쓰기(저장·삭제·합치기) 120회, 고치기(자동 저장) 600회, 읽기 300회, 비회원 템플릿 조회 60회. */
const WINDOW_MS = 10 * 60 * 1000;
export const VAULT_WRITE_LIMIT = { limit: 120, windowMs: WINDOW_MS } as const;
export const VAULT_UPDATE_LIMIT = { limit: 600, windowMs: WINDOW_MS } as const;
export const VAULT_READ_LIMIT = { limit: 300, windowMs: WINDOW_MS } as const;
export const VAULT_TEMPLATE_LIMIT = { limit: 60, windowMs: WINDOW_MS } as const;

export type VaultLimitKind = "read" | "write" | "update";

const KEY_LETTER = { read: "r", write: "w", update: "u" } as const;
const LIMIT_OF = { read: VAULT_READ_LIMIT, write: VAULT_WRITE_LIMIT, update: VAULT_UPDATE_LIMIT } as const;

export function vaultLimitKey(kind: VaultLimitKind, userId: string): string {
  return `vault:${KEY_LETTER[kind]}:${userId}`;
}

/** 프록시가 넘긴 첫 번째 IP를 SHA-256으로만 남긴다(원문 IP는 저장하지 않는다). */
export function templateLimitKey(forwardedFor: string | null, realIp: string | null): string {
  const ip = forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  return `vault:t:${createHash("sha256").update(ip).digest("hex")}`;
}

/** 통과하면 true. hits가 2 이상이면 그만큼 세고(한 번에 많이 하는 일), 하나라도 막히면 false. */
export async function checkVaultLimit(kind: VaultLimitKind, userId: string, hits = 1): Promise<boolean> {
  const key = vaultLimitKey(kind, userId);
  for (let i = 0; i < Math.max(1, hits); i += 1) {
    if (!(await rateLimit(key, LIMIT_OF[kind])).ok) return false;
  }
  return true;
}

export async function checkTemplateResolveLimit(): Promise<boolean> {
  const h = await headers();
  const key = templateLimitKey(h.get("x-forwarded-for"), h.get("x-real-ip"));
  return (await rateLimit(key, VAULT_TEMPLATE_LIMIT)).ok;
}
