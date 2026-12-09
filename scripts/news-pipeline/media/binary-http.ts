// 이미지 바이너리용 클라이언트. http.ts와 같은 방식(타임아웃·재시도·호스트별 간격·UA)에
// 리다이렉트 수동 추적(최대 3회, 매 단계 SSRF 검사)과 크기 상한(헤더+스트리밍)을 더했다.
import { HttpError } from "../http";
import { isFetchableUrl } from "./host";
import type { BinaryHttpClient, BinaryResponse } from "./types";

export interface BinaryClientOptions {
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly baseDelayMs?: number;
  readonly minIntervalMs?: number;
  readonly maxBytes?: number;
  readonly maxRedirects?: number;
  readonly userAgent?: string;
  readonly fetch?: typeof fetch;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

const DEFAULTS = {
  timeoutMs: 20_000,
  retries: 2,
  baseDelayMs: 500,
  minIntervalMs: 300,
  maxBytes: 8 * 1024 * 1024,
  maxRedirects: 3,
  userAgent: "promptfit-news-collector/0.1",
} as const;

/** 재시도해도 소용없는 실패 */
class FatalError extends HttpError {}

const defaultSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function readLimited(res: Response, url: string, maxBytes: number): Promise<Uint8Array> {
  const tooLarge = () => new FatalError(`이미지가 너무 큽니다(최대 ${maxBytes}바이트)`, 0, url);
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) throw tooLarge();
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.byteLength > maxBytes) throw tooLarge();
    return buf;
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
  return new Uint8Array(Buffer.concat(chunks));
}

export function createBinaryClient(opts: BinaryClientOptions = {}): BinaryHttpClient {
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

  /** 한 번의 시도(리다이렉트 포함). 타임아웃은 본문 수신까지 적용한다. */
  async function attempt(startUrl: string): Promise<BinaryResponse> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
    try {
      let url = startUrl;
      for (let hop = 0; hop <= cfg.maxRedirects; hop++) {
        if (!isFetchableUrl(url)) throw new FatalError("허용되지 않는 주소(비공개 호스트 또는 http(s) 아님)", 0, url);
        await throttle(new URL(url).host);
        const res = await doFetch(url, {
          headers: { "user-agent": cfg.userAgent, accept: "image/*" },
          redirect: "manual",
          signal: controller.signal,
        });
        if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
          await res.body?.cancel().catch(() => undefined);
          url = new URL(res.headers.get("location") as string, url).toString();
          continue;
        }
        if (!res.ok) {
          await res.body?.cancel().catch(() => undefined);
          throw new HttpError(`HTTP ${res.status}`, res.status, url);
        }
        return { bytes: await readLimited(res, url, cfg.maxBytes), contentType: res.headers.get("content-type") };
      }
      throw new FatalError(`리다이렉트가 ${cfg.maxRedirects}회를 넘음`, 0, startUrl);
    } catch (err) {
      if (err instanceof HttpError) throw err;
      const why = controller.signal.aborted ? `타임아웃(${cfg.timeoutMs}ms)` : err instanceof Error ? err.message : String(err);
      throw new HttpError(`요청 실패: ${why}`, 0, startUrl);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async getBinary(url) {
      let last: HttpError = new HttpError("요청 실패", 0, url);
      for (let i = 0; i <= cfg.retries; i++) {
        try {
          return await attempt(url);
        } catch (err) {
          if (!(err instanceof HttpError) || err instanceof FatalError) throw err;
          if (err.status >= 400 && err.status < 500 && err.status !== 429) throw err;
          last = err;
        }
        if (i < cfg.retries) await sleep(cfg.baseDelayMs * 2 ** i);
      }
      throw last;
    },
  };
}
