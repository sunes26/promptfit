"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveActionContext } from "@/lib/board/action-context";
import { getPrompts } from "@/lib/content";
import { reportError } from "@/lib/monitoring";
import { z } from "@/lib/zod";
import { createInputSchema, idSchema, importInputSchema, updateInputSchema } from "@/lib/vault/schema";
import { fail, ok } from "@/lib/vault/server/errors";
import { checkTemplateResolveLimit, checkVaultLimit, type VaultLimitKind } from "@/lib/vault/server/limits";
import {
  createItem,
  deleteItem,
  getItem,
  importItems,
  listItems,
  updateItem,
  type ImportSummary,
} from "@/lib/vault/server/repo";
import { findTemplateInputs } from "@/lib/vault/server/templates";
import type { VaultCreateInput, VaultErrorCode, VaultItem, VaultResult } from "@/lib/vault/types";

/*
 * 내 프롬프트 보관함 서버 액션. 얇은 층이다: 로그인 → 요청 제한 → 입력 검사 → repo.
 * 회원 세션 클라이언트로만 쓴다(service_role 우회 없음). 던지지 않고 VaultResult로 돌려준다.
 */

/** 합치기·북마크 이전은 이만큼 넣을 때마다 쓰기 한도를 한 번 더 쓴다(한 번에 많이 넣어도 한도를 피해 가지 못하게). */
const IMPORT_ITEMS_PER_HIT = 20;

const promptIdsSchema = (max: number) => z.array(z.string().min(1).max(200)).max(max);

interface MemberContext {
  readonly db: SupabaseClient;
  readonly userId: string;
}

function parse<S extends z.ZodType>(schema: S, value: unknown): VaultResult<z.output<S>> {
  const parsed = schema.safeParse(value);
  return parsed.success ? ok(parsed.data) : fail("invalid");
}

function sessionFailure(error: string): VaultResult<never> {
  const code: VaultErrorCode = error === "login" ? "login" : error === "unavailable" ? "unavailable" : "failed";
  return fail(code);
}

async function asMember<T>(
  kind: VaultLimitKind,
  run: (ctx: MemberContext) => Promise<VaultResult<T>>,
): Promise<VaultResult<T>> {
  const session = await resolveActionContext();
  if (!session.ok) return sessionFailure(session.error);
  const { supabase, userId } = session.ctx;
  try {
    if (!(await checkVaultLimit(kind, userId))) return fail("rate_limited");
    return await run({ db: supabase, userId });
  } catch (error) {
    reportError(error, { where: "vault/action" });
    return fail("failed");
  }
}

/** 가져오기 한 번의 비용: 시작한 묶음 수만큼 한도를 쓴다. 첫 번째는 asMember가 이미 썼다. */
async function chargeImport(userId: string, count: number): Promise<boolean> {
  const extra = Math.ceil(count / IMPORT_ITEMS_PER_HIT) - 1;
  return extra <= 0 || (await checkVaultLimit("write", userId, extra));
}

/** 입력 검사 → 실행 */
async function withInput<S extends z.ZodType, T>(
  kind: VaultLimitKind,
  schema: S,
  value: unknown,
  run: (ctx: MemberContext, input: z.output<S>) => Promise<VaultResult<T>>,
): Promise<VaultResult<T>> {
  return asMember(kind, async (ctx) => {
    const input = parse(schema, value);
    return input.ok ? run(ctx, input.data) : input;
  });
}

export async function listVaultAction(): Promise<VaultResult<VaultItem[]>> {
  return asMember("read", ({ db, userId }) => listItems(db, userId));
}

export async function getVaultItemAction(id: unknown): Promise<VaultResult<VaultItem>> {
  return withInput("read", idSchema, id, ({ db, userId }, itemId) => getItem(db, userId, itemId));
}

export async function createVaultItemAction(
  input: unknown,
): Promise<VaultResult<{ item: VaultItem; created: boolean }>> {
  return withInput("write", createInputSchema, input, ({ db, userId }, data) => createItem(db, userId, data));
}

export async function updateVaultItemAction(input: unknown): Promise<VaultResult<VaultItem>> {
  // 자동 저장이 자주 부르므로 쓰기와 따로 센다.
  return withInput("update", updateInputSchema, input, ({ db, userId }, data) => updateItem(db, userId, data));
}

export async function deleteVaultItemAction(id: unknown): Promise<VaultResult<null>> {
  return withInput("write", idSchema, id, ({ db, userId }, itemId) => deleteItem(db, userId, itemId));
}

export async function importVaultItemsAction(items: unknown): Promise<VaultResult<ImportSummary>> {
  return withInput("write", importInputSchema, items, async ({ db, userId }, data) =>
    (await chargeImport(userId, data.length)) ? importItems(db, userId, data) : fail("rate_limited"),
  );
}

/** 서버가 템플릿을 id로 찾아 넣는다. 없는 id는 건너뛴다(다시 해도 같음). */
export async function importTemplateBookmarksAction(promptIds: unknown): Promise<VaultResult<ImportSummary>> {
  return withInput("write", promptIdsSchema(200), promptIds, async ({ db, userId }, ids) => {
    if (!(await chargeImport(userId, ids.length))) return fail("rate_limited");
    const { inputs, missing } = findTemplateInputs(ids, getPrompts());
    const result = await importItems(db, userId, inputs);
    return result.ok ? ok({ ...result.data, skipped: result.data.skipped + missing }) : result;
  });
}

/** 비회원 북마크 이전용. 로그인이 필요 없고 공개 템플릿만 돌려준다. */
export async function resolveTemplatesAction(promptIds: unknown): Promise<VaultResult<VaultCreateInput[]>> {
  try {
    if (!(await checkTemplateResolveLimit())) return fail("rate_limited");
    const ids = parse(promptIdsSchema(50), promptIds);
    if (!ids.ok) return ids;
    return ok(findTemplateInputs(ids.data, getPrompts()).inputs);
  } catch (error) {
    reportError(error, { where: "vault/resolveTemplates" });
    return fail("failed");
  }
}
