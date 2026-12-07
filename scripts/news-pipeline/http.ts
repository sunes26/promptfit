// 재시도·타임아웃·호스트별 간격·크기 상한을 갖춘 HttpClient. fetch·sleep은 주입할 수 있다.
import type { FetchOptions, HttpClient } from "./types";

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly url: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/** 재시도해도 소용없는 실패(크기 초과 등) */
class FatalFetchError extends HttpError {}

export interface HttpClientOptions {
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly baseDelayMs?: number;
  readonly maxRetryAfterMs?: number;
  readonly minIntervalMs?: number;
  readonly maxBytes?: number;
  readonly userAgent?: string;
  readonly fetch?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

const DEFAULTS = {
  timeoutMs: 15_000,
  retries: 3,
  baseDelayMs: 500,
  maxRetryAfterMs: 30_000,
  minIntervalMs: 300,
  maxBytes: 5 * 1024 * 1024,
  userAgent: "promptfit-news-collector/0.1",
} as const;

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

function parseRetryAfter(value: string | null, nowMs: number): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - nowMs);
}

async function readLimited(res: Response, url: string, maxBytes: number): Promise<string> {
  const tooLarge = () => new FatalFetchError(`응답이 너무 큽니다(최대 ${maxBytes}바이트)`, 0, url);
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw tooLarge();
  if (!res.body) {
    const text = await res.text();
    if (Buffer.byteLength(text) > maxBytes) throw tooLarge();
    return text;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function createHttpClient(opts: HttpClientOptions = {}): HttpClient {
  const cfg = { ...DEFAULTS, ...opts };
  const doFetch = opts.fetch ?? fetch;
  const sleep = opts.sleep ?? defaultSleep;
  const now = opts.now ?? Date.now;
  const nextSlot = new Map<string, number>();

  async function throttle(host: string): Promise<void> {
    const t = now();
    const slot = Math.max(t, nextSlot.get(host) ?? 0);
    nextSlot.set(host, slot + cfg.minIntervalMs);
    if (slot > t) await sleep(slot - t);
  }

  async function attempt(url: string, headers: Record<string, string>): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
    try {
      return await doFetch(url, { headers, signal: controller.signal });
    } catch (err) {
      const why = controller.signal.aborted
        ? `타임아웃(${cfg.timeoutMs}ms)`
        : err instanceof Error
          ? err.message
          : String(err);
      throw new HttpError(`요청 실패: ${why}`, 0, url);
    } finally {
      clearTimeout(timer);
    }
  }

  async function request(url: string, fetchOpts?: FetchOptions): Promise<string> {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new HttpError(`지원하지 않는 프로토콜: ${parsed.protocol}`, 0, url);
    }
    const headers = { "user-agent": cfg.userAgent, ...fetchOpts?.headers };
    let last: HttpError = new HttpError("요청 실패", 0, url);
    for (let i = 0; i <= cfg.retries; i++) {
      await throttle(parsed.host);
      let waitMs = Math.min(cfg.baseDelayMs * 2 ** i, cfg.maxRetryAfterMs);
      try {
        const res = await attempt(url, headers);
        if (res.ok) return await readLimited(res, url, cfg.maxBytes);
        last = new HttpError(`HTTP ${res.status}`, res.status, url);
        const retryable = res.status === 429 || res.status >= 500;
        if (!retryable) throw last;
        const ra = res.status === 429 ? parseRetryAfter(res.headers.get("retry-after"), now()) : null;
        if (ra !== null) waitMs = Math.min(ra, cfg.maxRetryAfterMs);
        await res.body?.cancel().catch(() => undefined);
      } catch (err) {
        if (!(err instanceof HttpError) || err instanceof FatalFetchError) throw err;
        if (err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
        last = err;
      }
      if (i < cfg.retries) await sleep(waitMs);
    }
    throw last;
  }

  return {
    getText: (url, o) => request(url, o),
    async getJson(url, o) {
      const text = await request(url, o);
      try {
        return JSON.parse(text) as unknown;
      } catch {
        throw new HttpError("JSON 응답을 해석하지 못했습니다", 0, url);
      }
    },
  };
}
