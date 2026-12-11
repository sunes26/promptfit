import { vi } from "vitest";
import type { VaultItem, VaultResult } from "@/lib/vault/types";
import type { VaultView } from "@/lib/vault/use-vault";

/** 테스트용 보관함 항목. 필요한 값만 덮어쓴다. */
export function makeItem(overrides: Partial<VaultItem> = {}): VaultItem {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    title: "회의록 정리",
    body: "아래 [회의록]을 [읽을 사람]이 읽기 좋게 정리해 줘.",
    originalBody: "아래 [회의록]을 정리해 줘.",
    sourceType: "template",
    sourceRef: "tpl-1",
    sourceHref: "/prompts/meeting-notes",
    blankValues: {},
    memo: "",
    createdAt: "2026-12-09T01:00:00.000Z",
    updatedAt: "2026-12-09T01:00:00.000Z",
    ...overrides,
  };
}

export const OK_NULL: VaultResult<null> = { ok: true, data: null };

/** useVault 목. 상태를 바꾸는 함수는 모두 vi.fn이다. */
export function makeVault(overrides: Partial<VaultView> = {}): VaultView {
  const items = overrides.items ?? [];
  return {
    ready: true,
    mode: "member",
    items,
    error: null,
    pendingLocal: 0,
    refresh: vi.fn(async () => undefined),
    retryMerge: vi.fn(async () => undefined),
    findBySource: vi.fn(() => null),
    getById: vi.fn((id: string) => items.find((i) => i.id === id) ?? null),
    create: vi.fn(async (input) => ({
      ok: true as const,
      data: {
        created: true,
        item: makeItem({ ...input, id: "22222222-2222-4222-8222-222222222222", memo: input.memo ?? "" }),
      },
    })),
    update: vi.fn(async (id, patch) => ({
      ok: true as const,
      data: makeItem({ ...(items.find((i) => i.id === id) ?? {}), ...patch, id }),
    })),
    remove: vi.fn(async () => OK_NULL),
    ...overrides,
  };
}
