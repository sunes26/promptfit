/**
 * 아주 작은 슬라이딩 윈도 요청 제한기(메모리).
 *
 * 주의: 서버 인스턴스마다 따로 센다(서버리스에서는 인스턴스가 늘면 한도도 늘어난다).
 * 남용을 완만하게 막는 용도이고, P3에서 DB 기반으로 옮긴다.
 * 키에는 IP 원문 대신 해시를 넘긴다(라우트에서 SHA-256).
 */
export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  ok: boolean;
  /** 막혔을 때 다시 시도할 수 있기까지 남은 초(통과하면 0) */
  retryAfter: number;
}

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

export function rateLimit(key: string, opts: RateLimitOptions): RateLimitResult {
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

/** 테스트용 초기화 */
export function resetRateLimit(): void {
  hits.clear();
}
