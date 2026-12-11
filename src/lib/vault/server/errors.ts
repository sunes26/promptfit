import { reportError } from "@/lib/monitoring";
import { VAULT_MESSAGES, type VaultErrorCode, type VaultResult } from "../types";

export interface DbErrorLike {
  readonly code?: string | null;
  readonly message?: string | null;
}

export function ok<T>(data: T): VaultResult<T> {
  return { ok: true, data };
}

export function fail(code: VaultErrorCode): VaultResult<never> {
  return { ok: false, code, message: VAULT_MESSAGES[code] };
}

/** 트리거가 던진 200개 한도 오류 */
export function isLimitError(error: DbErrorLike): boolean {
  return error.code === "P0001" && (error.message ?? "").includes("saved_prompts_limit");
}

/** 같은 출처 중복(부분 유일 인덱스) */
export function isDuplicateError(error: DbErrorLike): boolean {
  return error.code === "23505";
}

/** 오류 보고. 본문·제목·메모가 로그에 들어가지 않도록 코드만 남긴다. */
export function reportVaultError(step: string, error: DbErrorLike | unknown): void {
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as DbErrorLike).code) : "unknown";
  reportError(new Error(`saved_prompts ${step} failed (${code})`), { where: `vault/${step}` });
}
