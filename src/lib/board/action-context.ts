import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { reportError } from "@/lib/monitoring";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { failure } from "./action-errors";
import type { ActionFailure } from "./action-types";

export interface ActionContext {
  readonly supabase: SupabaseClient;
  readonly userId: string;
}

export type ContextResult =
  | { readonly ok: true; readonly ctx: ActionContext }
  | ActionFailure;

/**
 * 서버 액션 공통 준비: env 확인 → 서버 클라이언트 → 로그인 확인.
 * 작성자 같은 신뢰하면 안 되는 값은 클라이언트 입력이 아니라 여기서 얻은 userId만 쓴다.
 */
export async function resolveActionContext(): Promise<ContextResult> {
  if (!readSupabaseEnv()) return failure("unavailable");
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return failure("login");
    return { ok: true, ctx: { supabase, userId: data.user.id } };
  } catch (error) {
    reportError(error, { where: "board/action-context" });
    return failure("failed");
  }
}

/** 로그인 없이 쓰는 클라이언트(조회수). env가 없거나 만들지 못하면 null. */
export async function resolveAnonymousClient(): Promise<SupabaseClient | null> {
  if (!readSupabaseEnv()) return null;
  try {
    return await createSupabaseServerClient();
  } catch (error) {
    reportError(error, { where: "board/action-context" });
    return null;
  }
}

/** 서버 컴포넌트용: 지금 로그인한 사용자. 없거나 확인에 실패하면 null. */
export async function getSessionUser(): Promise<User | null> {
  const supabase = await resolveAnonymousClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getUser();
    return error ? null : data.user;
  } catch (error) {
    reportError(error, { where: "board/session-user" });
    return null;
  }
}
