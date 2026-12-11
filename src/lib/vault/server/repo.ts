import type { SupabaseClient } from "@supabase/supabase-js";
import { reportError } from "@/lib/monitoring";
import { pruneBlankValues } from "../blanks";
import type { CreateInput, UpdateInput } from "../schema";
import { VAULT_LIMITS, type VaultItem, type VaultResult } from "../types";
import { fail, isDuplicateError, isLimitError, ok, reportVaultError } from "./errors";
import { ROW_COLUMNS, rowToItem } from "./rows";

/*
 * saved_prompts 읽기·쓰기. 회원 세션 클라이언트와 userId를 받는다(RLS가 한 번 더 막는다).
 * service_role 클라이언트로는 부르지 않는다.
 */

const TABLE = "saved_prompts";

export interface ImportSummary {
  imported: number;
  skipped: number;
  /** 계정 한도에 닿아 멈췄다 */
  limited: boolean;
  /** 앞에서부터 처리한 입력 개수(넣었거나 같은 출처라 건너뛴 것). 멈춘 자리부터는 처리하지 않았다. */
  processed: number;
  /** 한도가 아닌 오류로 멈췄다. processed까지는 이미 반영됐으니 그 뒤만 다시 해야 한다. */
  failed: boolean;
}

function toItem(row: unknown): VaultResult<VaultItem> {
  const item = rowToItem(row);
  return item ? ok(item) : fail("failed");
}

export async function listItems(db: SupabaseClient, userId: string): Promise<VaultResult<VaultItem[]>> {
  const { data, error } = await db
    .from(TABLE)
    .select(ROW_COLUMNS)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(VAULT_LIMITS.maxItems);
  if (error) {
    reportVaultError("list", error);
    return fail("failed");
  }
  const items = (data ?? []).map(rowToItem).filter((i): i is VaultItem => i !== null);
  return ok(items);
}

export async function getItem(db: SupabaseClient, userId: string, id: string): Promise<VaultResult<VaultItem>> {
  const { data, error } = await db.from(TABLE).select(ROW_COLUMNS).eq("user_id", userId).eq("id", id).maybeSingle();
  if (error) {
    reportVaultError("get", error);
    return fail("failed");
  }
  return data ? toItem(data) : fail("not_found");
}

async function findBySource(db: SupabaseClient, userId: string, input: CreateInput): Promise<VaultResult<VaultItem>> {
  const { data, error } = await db
    .from(TABLE)
    .select(ROW_COLUMNS)
    .eq("user_id", userId)
    .eq("source_type", input.sourceType)
    .eq("source_ref", input.sourceRef)
    .maybeSingle();
  if (error || !data) {
    if (error) reportVaultError("find-source", error);
    return fail("failed");
  }
  return toItem(data);
}

export async function createItem(
  db: SupabaseClient,
  userId: string,
  input: CreateInput,
): Promise<VaultResult<{ item: VaultItem; created: boolean }>> {
  const { data, error } = await db
    .from(TABLE)
    .insert({
      user_id: userId,
      title: input.title,
      body: input.body,
      original_body: input.originalBody,
      source_type: input.sourceType,
      source_ref: input.sourceRef,
      source_href: input.sourceHref,
      blank_values: input.blankValues,
      memo: input.memo,
    })
    .select(ROW_COLUMNS)
    .single();
  if (error) {
    if (isLimitError(error)) return fail("limit");
    if (isDuplicateError(error)) {
      const existing = await findBySource(db, userId, input);
      return existing.ok ? ok({ item: existing.data, created: false }) : existing;
    }
    reportVaultError("create", error);
    return fail("failed");
  }
  const item = toItem(data);
  return item.ok ? ok({ item: item.data, created: true }) : item;
}

function buildPatch(input: UpdateInput, current: Pick<VaultItem, "body" | "blankValues"> | null): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.memo !== undefined) patch.memo = input.memo;
  if (input.body !== undefined) patch.body = input.body;
  if (current && (input.body !== undefined || input.blankValues !== undefined)) {
    patch.blank_values = pruneBlankValues(input.body ?? current.body, input.blankValues ?? current.blankValues);
  }
  return patch;
}

export async function updateItem(db: SupabaseClient, userId: string, input: UpdateInput): Promise<VaultResult<VaultItem>> {
  const needsCurrent = input.body !== undefined || input.blankValues !== undefined;
  let current: VaultItem | null = null;
  if (needsCurrent) {
    const read = await getItem(db, userId, input.id);
    if (!read.ok) return read;
    current = read.data;
  }
  const patch = buildPatch(input, current);
  const { data, error } = await db
    .from(TABLE)
    .update(patch)
    .eq("user_id", userId)
    .eq("id", input.id)
    .select(ROW_COLUMNS)
    .maybeSingle();
  if (error) {
    reportVaultError("update", error);
    return fail("failed");
  }
  return data ? toItem(data) : fail("not_found");
}

export async function deleteItem(db: SupabaseClient, userId: string, id: string): Promise<VaultResult<null>> {
  const { data, error } = await db.from(TABLE).delete().eq("user_id", userId).eq("id", id).select("id");
  if (error) {
    reportVaultError("delete", error);
    return fail("failed");
  }
  return (data ?? []).length > 0 ? ok(null) : fail("not_found");
}

/**
 * 차례로 넣는다. 같은 출처는 건너뛰고(계정 쪽이 이김), 한도에 닿거나 오류가 나면 멈춘다.
 * 멈춰도 오류로 돌려주지 않고 어디까지 했는지(processed)를 알려 줘서, 다시 할 때 이미 넣은 것을 또 넣지 않게 한다.
 */
export async function importItems(
  db: SupabaseClient,
  userId: string,
  inputs: readonly CreateInput[],
): Promise<VaultResult<ImportSummary>> {
  let imported = 0;
  let skipped = 0;
  const summary = (limited: boolean, failed: boolean): VaultResult<ImportSummary> =>
    ok({ imported, skipped, limited, processed: imported + skipped, failed });
  for (const input of inputs) {
    let result: VaultResult<{ item: VaultItem; created: boolean }>;
    try {
      result = await createItem(db, userId, input);
    } catch (error) {
      reportError(error, { where: "vault/import" });
      return summary(false, true);
    }
    if (result.ok) {
      if (result.data.created) imported += 1;
      else skipped += 1;
    } else {
      return summary(result.code === "limit", result.code !== "limit");
    }
  }
  return summary(false, false);
}
