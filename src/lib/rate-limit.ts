import "server-only";

import { reportError } from "@/lib/monitoring";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * 요청 횟수 제한기.
 *
 * 1순위: Supabase 공유 저장소(마이그레이션 0030의 public.rate_limit_hit, 고정 창 카운터).
 *        서버리스 인스턴스가 여러 개여도 같은 키는 한 곳에서 센다. service_role 클라이언트로만 부른다.
 * 2순위: 저장소를 쓸 수 없으면(관리자 키 없음·RPC 실패·시간 초과) 인스턴스 메모리 슬라이딩 창.
 *        이때는 인스턴스마다 따로 세므로 한도가 느슨해진다. 요청을 막지 않고 계속 받는 쪽을 택한다.
 * 키에는 IP·이메일 원문 대신 해시나 회원 id를 넘긴다(라우트에서 SHA-256).
 */
export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  /**
   * 공유 저장소를 못 쓰면 메모리로 넘어가지 않고 막는다.
   * 남에게 메일을 보내는 엔드포인트처럼, 한도가 느슨해지면 안 되는 곳에서 쓴다.
   */
  failClosed?: boolean;
}

/** failClosed인데 저장소를 못 쓸 때 안내하는 재시도 간격(초) */
export const FAIL_CLOSED_RETRY_SECONDS = 60;

export interface RateLimitResult {
  ok: boolean;
  /** 막혔을 때 다시 시도할 수 있기까지 남은 초(통과하면 0) */
  retryAfter: number;
}

/** 저장소 응답이 늦으면 기다리지 않고 메모리로 넘어간다. */
const STORE_TIMEOUT_MS = 1500;
/** 저장소가 계속 실패해도 오류 보고는 인스턴스당 이 간격에 한 번만(로그 폭주 방지). */
export const REPORT_INTERVAL_MS = 5 * 60 * 1000;
let lastReportAt = Number.NEGATIVE_INFINITY;

function reportStoreFailure(error: unknown): void {
  const now = Date.now();
  if (now - lastReportAt < REPORT_INTERVAL_MS) return;
  lastReportAt = now;
  reportError(error, { module: "rate-limit", step: "shared-store" });
}

export async function rateLimit(key: string, opts: RateLimitOptions): Promise<RateLimitResult> {
  const shared = await hitSharedStore(key, opts);
  if (shared) return shared;
  if (opts.failClosed) return { ok: false, retryAfter: FAIL_CLOSED_RETRY_SECONDS };
  return hitMemory(key, opts);
}

interface StoreRow {
  ok: boolean;
  retry_after: number;
}

function isStoreRow(value: unknown): value is StoreRow {
  if (typeof value !== "object" || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.ok === "boolean" && typeof row.retry_after === "number";
}

async function hitSharedStore(key: string, opts: RateLimitOptions): Promise<RateLimitResult | null> {
  const admin = createSupabaseAdminClient();
  if (!admin) return null;
  try {
    const { data, error } = await admin
      .rpc("rate_limit_hit", {
        p_key: key,
        p_limit: opts.limit,
        p_window_seconds: Math.max(1, Math.ceil(opts.windowMs / 1000)),
      })
      .abortSignal(AbortSignal.timeout(STORE_TIMEOUT_MS));
    if (error) throw error;
    const row: unknown = Array.isArray(data) ? data[0] : data;
    if (!isStoreRow(row)) throw new Error("rate_limit_hit: unexpected response");
    return { ok: row.ok, retryAfter: row.ok ? 0 : Math.max(1, row.retry_after) };
  } catch (error) {
    reportStoreFailure(error);
    return null;
  }
}

// ---- 인스턴스 메모리(대체 경로) ----

const MAX_KEYS = 5000;
/** 키마다 자기 창 길이를 함께 기억한다(정리할 때 호출한 쪽의 창이 아니라 각자의 창으로 판단한다). */
interface Entry {
  readonly stamps: readonly number[];
  readonly windowMs: number;
}

const hits = new Map<string, Entry>();

function prune(now: number): void {
  for (const [key, { stamps, windowMs }] of hits) {
    const last = stamps[stamps.length - 1];
    if (last === undefined || now - last >= windowMs) hits.delete(key);
  }
}

function hitMemory(key: string, opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  if (hits.size > MAX_KEYS) prune(now);
  const recent = (hits.get(key)?.stamps ?? []).filter((t) => now - t < opts.windowMs);
  if (recent.length >= opts.limit) {
    hits.set(key, { stamps: recent, windowMs: opts.windowMs });
    const oldest = recent[0] ?? now;
    return { ok: false, retryAfter: Math.max(1, Math.ceil((oldest + opts.windowMs - now) / 1000)) };
  }
  hits.set(key, { stamps: [...recent, now], windowMs: opts.windowMs });
  return { ok: true, retryAfter: 0 };
}

/** 테스트용 초기화(메모리 경로와 오류 보고 간격) */
export function resetRateLimit(): void {
  hits.clear();
  lastReportAt = Number.NEGATIVE_INFINITY;
}
