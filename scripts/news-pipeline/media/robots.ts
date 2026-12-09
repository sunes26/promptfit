// 단순 robots.txt 검사기. 호스트별 캐시. `User-agent: *`(또는 우리 토큰) 그룹의 Allow/Disallow, 가장 긴 매치 우선.
import type { HttpClient } from "../types";

export const ROBOTS_AGENT = "promptfit-news-collector";

export interface RobotsDecision {
  readonly allowed: boolean;
  /** 불허 사유(허용이면 없음) */
  readonly reason?: string;
}

export interface Rule {
  readonly allow: boolean;
  readonly pattern: string;
}

export interface RobotsChecker {
  check(url: string): Promise<RobotsDecision>;
}

/** robots.txt 본문에서 우리에게 적용되는 규칙 목록을 뽑는다(전용 그룹이 있으면 그것만, 없으면 *). */
export function parseRobots(text: string, agent: string = ROBOTS_AGENT): readonly Rule[] {
  type Group = { agents: string[]; rules: Rule[] };
  const groups: Group[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && current) {
      lastWasAgent = false;
      if (value !== "") current.rules.push({ allow: key === "allow", pattern: value });
    } else {
      lastWasAgent = false;
    }
  }
  const token = agent.toLowerCase();
  const specific = groups.filter((g) => g.agents.some((a) => a !== "*" && token.includes(a)));
  const chosen = specific.length > 0 ? specific : groups.filter((g) => g.agents.includes("*"));
  return chosen.flatMap((g) => g.rules);
}

function patternToRegExp(pattern: string): RegExp {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`);
}

/** 가장 긴 패턴이 이긴다. 같은 길이면 Allow 우선. 규칙이 없으면 허용. */
export function isPathAllowed(rules: readonly Rule[], pathAndQuery: string): boolean {
  const hits = rules
    .filter((r) => patternToRegExp(r.pattern).test(pathAndQuery))
    .sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow));
  return hits.length === 0 ? true : hits[0].allow;
}

type Policy = { readonly rules: readonly Rule[] } | { readonly denied: string };

function statusOf(err: unknown): number {
  const s = (err as { status?: unknown } | null)?.status;
  return typeof s === "number" ? s : 0;
}

/** 404 등 일반 4xx는 "robots 없음"으로 보고 허용. 401/403/429·5xx·네트워크 오류는 보수적으로 불허. */
async function loadPolicy(http: HttpClient, origin: string): Promise<Policy> {
  try {
    return { rules: parseRobots(await http.getText(`${origin}/robots.txt`)) };
  } catch (err) {
    const status = statusOf(err);
    const msg = err instanceof Error ? err.message : String(err);
    if (status >= 400 && status < 500 && ![401, 403, 429].includes(status)) return { rules: [] };
    return { denied: `robots.txt를 확인하지 못해 보수적으로 불허(${status || "네트워크"}: ${msg})` };
  }
}

export function createRobotsChecker(http: HttpClient): RobotsChecker {
  const cache = new Map<string, Promise<Policy>>();
  return {
    async check(url) {
      let u: URL;
      try {
        u = new URL(url);
      } catch {
        return { allowed: false, reason: "URL을 해석하지 못함" };
      }
      if (u.protocol !== "http:" && u.protocol !== "https:") return { allowed: false, reason: "http(s)가 아님" };
      const origin = u.origin;
      const cached = cache.get(origin) ?? loadPolicy(http, origin);
      cache.set(origin, cached);
      const policy = await cached;
      if ("denied" in policy) return { allowed: false, reason: policy.denied };
      return isPathAllowed(policy.rules, u.pathname + u.search)
        ? { allowed: true }
        : { allowed: false, reason: `robots.txt가 허용하지 않음(${u.host})` };
    },
  };
}
