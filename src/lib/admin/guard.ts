import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { notFound, unstable_rethrow } from "next/navigation";
import { reportError } from "@/lib/monitoring";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminRole } from "./types";

/**
 * 운영자 컨텍스트. 모든 관리자 페이지·서버 액션은 첫 줄에서 requireStaff()/requireAdmin() 또는
 * resolveStaff()/resolveAdmin()으로 이것을 얻는다(서비스 키를 쓰는 함수는 이 값을 인자로 요구한다).
 */
export interface AdminContext {
  readonly supabase: SupabaseClient;
  readonly userId: string;
  readonly role: AdminRole;
  readonly nickname: string;
}

interface WhoAmI {
  readonly id: string;
  readonly role: string;
  readonly nickname: string;
  readonly email_confirmed: boolean;
}

function isWhoAmI(value: unknown): value is WhoAmI {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.role === "string" &&
    typeof v.nickname === "string" &&
    typeof v.email_confirmed === "boolean"
  );
}

function isStaffRole(role: string): role is AdminRole {
  return role === "moderator" || role === "admin";
}

/**
 * 순수 판정: 주어진 클라이언트로 접속자를 확인해 운영자면 컨텍스트를, 아니면 null을 돌려준다.
 * getUser()는 서버에서 토큰을 검증한다(쿠키 값을 믿지 않는다). role은 DB 함수가 돌려준 값만 쓴다.
 */
export async function resolveAdminContext(
  supabase: SupabaseClient,
  required: AdminRole,
): Promise<AdminContext | null> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  const { data, error } = await supabase.rpc("admin_whoami");
  if (error || !isWhoAmI(data)) return null;
  if (data.id !== userData.user.id) return null;
  if (!data.email_confirmed || !isStaffRole(data.role)) return null;
  if (required === "admin" && data.role !== "admin") return null;

  return { supabase, userId: data.id, role: data.role, nickname: data.nickname };
}

async function resolve(required: AdminRole): Promise<AdminContext | null> {
  if (!readSupabaseEnv()) return null;
  try {
    // 쿠키 읽기와 세션 확인(Date.now 사용)이 프리렌더에 들어가지 않도록 요청 시점까지 기다린다.
    await io();
    return await resolveAdminContext(await createSupabaseServerClient(), required);
  } catch (error) {
    // 프리렌더가 중간에 끊기며 나는 중단은 오류가 아니다. 삼키지 않고 Next에 돌려준다.
    unstable_rethrow(error);
    if (error instanceof Error && error.name === "AbortError") throw error;
    reportError(error, { where: "admin/guard" });
    return null;
  }
}

/** 서버 액션용: 운영자가 아니면 null. 호출한 쪽이 고정 문구로 거절한다. */
export function resolveStaff(): Promise<AdminContext | null> {
  return resolve("moderator");
}

export function resolveAdmin(): Promise<AdminContext | null> {
  return resolve("admin");
}

/** 페이지용: 운영자가 아니면 404. /admin이 있다는 사실을 드러내지 않는다. */
export async function requireStaff(): Promise<AdminContext> {
  const ctx = await resolveStaff();
  if (!ctx) notFound();
  return ctx;
}

export async function requireAdmin(): Promise<AdminContext> {
  const ctx = await resolveAdmin();
  if (!ctx) notFound();
  return ctx;
}
