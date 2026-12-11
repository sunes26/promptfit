import { reportError } from "@/lib/monitoring";
import {
  GUEST_LIMIT_MESSAGE,
  SOURCE_TYPES,
  VAULT_LIMITS,
  VAULT_MESSAGES,
  type VaultCreateInput,
  type VaultItem,
  type VaultResult,
  type VaultSourceType,
  type VaultUpdateInput,
} from "./types";
import { isSitePath, isUuid } from "./site-path";

/*
 * 비회원 보관함: 이 브라우저 localStorage에만 저장한다(최대 20개).
 * 서버로 가지 않으므로 zod 대신 손글씨 검사기로 형식이 틀린 항목만 버린다.
 */

export const LOCAL_VAULT_KEY = "promptfit:vault:v1";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isSourceType = (v: unknown): v is VaultSourceType => SOURCE_TYPES.some((t) => t === v);
const isIso = (v: unknown): v is string => typeof v === "string" && !Number.isNaN(Date.parse(v));

/** 문자열 값만 남긴다. 서버 한도(바이트)를 넘으면 합치기 때 통째로 거절되므로 비운다. */
function parseBlankValues(v: unknown): Record<string, string> {
  if (!isRecord(v)) return {};
  const values = Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === "string"));
  return new TextEncoder().encode(JSON.stringify(values)).length <= VAULT_LIMITS.blankValuesBytes ? values : {};
}

const isOptionalText = (v: unknown, max: number): v is string | null =>
  v === null || (typeof v === "string" && v.length >= 1 && v.length <= max);

/** 형식이 맞으면 항목으로, 아니면 null. */
export function parseLocalItem(raw: unknown): VaultItem | null {
  if (!isRecord(raw)) return null;
  const { id, title, body, originalBody, sourceType, sourceRef, sourceHref, memo, createdAt, updatedAt } = raw;
  if (typeof id !== "string" || !isUuid(id) || typeof title !== "string" || typeof body !== "string") return null;
  if (!isSourceType(sourceType) || !isIso(createdAt) || !isIso(updatedAt)) return null;
  if (title.length > VAULT_LIMITS.title || body.length > VAULT_LIMITS.body) return null;
  if (!isOptionalText(originalBody, VAULT_LIMITS.body) || !isOptionalText(sourceRef, VAULT_LIMITS.sourceRef)) return null;
  if (sourceHref !== null && (typeof sourceHref !== "string" || sourceHref.length > VAULT_LIMITS.sourceHref || !isSitePath(sourceHref))) return null;
  return {
    id,
    title,
    body,
    originalBody,
    sourceType,
    sourceRef,
    sourceHref,
    blankValues: parseBlankValues(raw.blankValues),
    memo: typeof memo === "string" ? memo.slice(0, VAULT_LIMITS.memo) : "",
    createdAt,
    updatedAt,
  };
}

const byUpdatedDesc = (a: VaultItem, b: VaultItem): number => (a.updatedAt === b.updatedAt ? 0 : a.updatedAt > b.updatedAt ? -1 : 1);

export function sortItems(items: readonly VaultItem[]): VaultItem[] {
  return [...items].sort(byUpdatedDesc);
}

const hasStorage = (): boolean => typeof window !== "undefined";

/** 저장된 항목(updatedAt 내림차순). 깨진 항목은 버리고, 같은 출처는 하나만 둔다. */
export function readLocalItems(): VaultItem[] {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_VAULT_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const items: VaultItem[] = [];
    for (const entry of parsed) {
      const item = parseLocalItem(entry);
      if (!item) continue;
      const key = item.sourceRef === null ? `id:${item.id}` : `${item.sourceType}:${item.sourceRef}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(item);
    }
    return sortItems(items).slice(0, VAULT_LIMITS.maxGuestItems);
  } catch (error) {
    reportError(error, { scope: "vault.local.read" });
    return [];
  }
}

function writeLocalItems(items: readonly VaultItem[]): boolean {
  try {
    window.localStorage.setItem(LOCAL_VAULT_KEY, JSON.stringify(items));
    return true;
  } catch (error) {
    reportError(error, { scope: "vault.local.write" });
    return false;
  }
}

const fail = <T>(code: "limit" | "not_found" | "failed" | "invalid", message: string): VaultResult<T> => ({ ok: false, code, message });

function newId(): string {
  return globalThis.crypto.randomUUID();
}

export function createLocalItem(input: VaultCreateInput): VaultResult<{ item: VaultItem; created: boolean }> {
  if (!hasStorage()) return fail("failed", VAULT_MESSAGES.failed);
  const items = readLocalItems();
  if (input.sourceRef !== null) {
    const same = items.find((i) => i.sourceType === input.sourceType && i.sourceRef === input.sourceRef);
    if (same) return { ok: true, data: { item: same, created: false } };
  }
  if (items.length >= VAULT_LIMITS.maxGuestItems) return fail("limit", GUEST_LIMIT_MESSAGE);
  const now = new Date().toISOString();
  const item: VaultItem = {
    id: newId(),
    title: input.title,
    body: input.body,
    originalBody: input.originalBody,
    sourceType: input.sourceType,
    sourceRef: input.sourceRef,
    sourceHref: input.sourceHref,
    blankValues: { ...input.blankValues },
    memo: input.memo ?? "",
    createdAt: now,
    updatedAt: now,
  };
  if (!writeLocalItems([item, ...items])) return fail("failed", VAULT_MESSAGES.failed);
  return { ok: true, data: { item, created: true } };
}

export function updateLocalItem(id: string, patch: VaultUpdateInput): VaultResult<VaultItem> {
  if (!hasStorage()) return fail("failed", VAULT_MESSAGES.failed);
  const items = readLocalItems();
  const current = items.find((i) => i.id === id);
  if (!current) return fail("not_found", VAULT_MESSAGES.not_found);
  const next: VaultItem = {
    ...current,
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.body !== undefined ? { body: patch.body } : {}),
    ...(patch.blankValues !== undefined ? { blankValues: { ...patch.blankValues } } : {}),
    ...(patch.memo !== undefined ? { memo: patch.memo } : {}),
    updatedAt: new Date().toISOString(),
  };
  const merged = items.map((i) => (i.id === id ? next : i));
  if (!writeLocalItems(merged)) return fail("failed", VAULT_MESSAGES.failed);
  return { ok: true, data: next };
}

/** 없는 id를 지워도 성공으로 본다. */
export function removeLocalItems(ids: readonly string[]): VaultResult<null> {
  if (!hasStorage()) return fail("failed", VAULT_MESSAGES.failed);
  const drop = new Set(ids);
  const kept = readLocalItems().filter((i) => !drop.has(i.id));
  if (!writeLocalItems(kept)) return fail("failed", VAULT_MESSAGES.failed);
  return { ok: true, data: null };
}

export function clearLocalItems(): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(LOCAL_VAULT_KEY);
  } catch (error) {
    reportError(error, { scope: "vault.local.clear" });
  }
}

/** 서버로 보낼 값(id·시각 제외). */
export function toCreateInput(item: VaultItem): VaultCreateInput {
  return {
    title: item.title,
    body: item.body,
    originalBody: item.originalBody,
    sourceType: item.sourceType,
    sourceRef: item.sourceRef,
    sourceHref: item.sourceHref,
    blankValues: { ...item.blankValues },
    memo: item.memo,
  };
}
