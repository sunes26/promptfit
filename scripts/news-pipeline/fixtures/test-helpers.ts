// 수집기 단위 테스트용 보조 도구(가짜 HttpClient·deps·기간).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { CollectorDeps, FetchOptions, HttpClient, Period } from "../types";

/** 2026-W49: 2026-11-28 00:00 ~ 2026-12-04 23:59:59.999 KST */
export const PERIOD_W49: Period = {
  start: new Date("2026-11-27T15:00:00.000Z"),
  end: new Date("2026-12-04T14:59:59.999Z"),
  weekKey: "2026-W49",
};

export const NOW = new Date("2026-12-05T01:00:00.000Z");

export function fixture(name: string): string {
  return readFileSync(fileURLToPath(new URL(`./${name}`, import.meta.url)), "utf8");
}

export interface RequestLog {
  readonly url: string;
  readonly opts?: FetchOptions;
}

export interface FakeHttp extends HttpClient {
  readonly requests: RequestLog[];
}

/** handler가 문자열/객체를 돌려주거나 throw한다. */
export function fakeHttp(handler: (url: string, opts?: FetchOptions) => unknown): FakeHttp {
  const requests: RequestLog[] = [];
  return {
    requests,
    async getText(url, opts) {
      requests.push({ url, opts });
      return String(await handler(url, opts));
    },
    async getJson(url, opts) {
      requests.push({ url, opts });
      return handler(url, opts);
    },
  };
}

export interface TestDeps extends CollectorDeps {
  readonly logs: string[];
}

export function makeDeps(http: HttpClient, env: Record<string, string | undefined> = {}): TestDeps {
  const logs: string[] = [];
  return {
    http,
    env,
    now: () => NOW,
    log: {
      info: (m) => logs.push(`info ${m}`),
      warn: (m) => logs.push(`warn ${m}`),
      error: (m) => logs.push(`error ${m}`),
    },
    logs,
  };
}
