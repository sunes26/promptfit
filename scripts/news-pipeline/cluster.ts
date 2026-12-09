// 사건 묶기 1단계(5.1, 룰): 같은 URL, 같은 "제품명+버전" 키, 같은 저장소 URL. 입력을 바꾸지 않는다.
import { defaultRules, modelKeyOf, type Rules } from "./rules";
import { normalizeUrl, urlHash } from "./url";
import type { Candidate, CandidateMetrics } from "./types";

export interface Cluster {
  readonly id: string;
  readonly representative: Candidate;
  /** 대표를 포함한 전체 구성원(입력 순서) */
  readonly members: readonly Candidate[];
}

const GITHUB_RESERVED = new Set([
  "topics", "orgs", "features", "marketplace", "sponsors", "settings", "login", "about", "pricing",
  "collections", "trending", "explore", "search", "apps", "enterprise", "customer-stories",
]);

/** github.com/owner/repo 형태면 소문자 "owner/repo", 아니면 null. */
export function repoKeyOf(url: string): string | null {
  const normalized = normalizeUrl(url);
  if (!normalized) return null;
  const u = new URL(normalized);
  if (u.hostname !== "github.com") return null;
  const [owner, repo] = u.pathname.split("/").filter(Boolean);
  if (!owner || !repo || GITHUB_RESERVED.has(owner.toLowerCase())) return null;
  return `${owner}/${repo}`.toLowerCase();
}

function keysOf(c: Candidate, rules: Rules): string[] {
  const keys: string[] = [];
  const url = normalizeUrl(c.url);
  if (url) keys.push(`url:${url}`);
  const model = modelKeyOf(c.title, rules);
  if (model) keys.push(`model:${model}`);
  const repo = repoKeyOf(c.url);
  if (repo) keys.push(`repo:${repo}`);
  return keys;
}

function findRoot(parent: number[], i: number): number {
  let root = i;
  while (parent[root] !== root) root = parent[root] as number;
  let cur = i;
  while (parent[cur] !== root) {
    const next = parent[cur] as number;
    parent[cur] = root;
    cur = next;
  }
  return root;
}

const KIND_RANK: Readonly<Record<string, number>> = { manual: 0, official: 1, video: 2, code: 3, community: 4 };

/** 대표 선정: 출처 등급(tier 숫자가 작을수록 높음) -> 커뮤니티 아님 -> 일찍 나온 것 -> URL */
export function compareRepresentative(a: Candidate, b: Candidate): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  const ka = KIND_RANK[a.kind] ?? 9;
  const kb = KIND_RANK[b.kind] ?? 9;
  if (ka !== kb) return ka - kb;
  const ta = Date.parse(a.publishedAt);
  const tb = Date.parse(b.publishedAt);
  if (ta !== tb && !Number.isNaN(ta) && !Number.isNaN(tb)) return ta - tb;
  return a.url < b.url ? -1 : a.url > b.url ? 1 : 0;
}

export function clusterCandidates(cands: readonly Candidate[], rules: Rules = defaultRules()): Cluster[] {
  const parent = cands.map((_, i) => i);
  const owner = new Map<string, number>();
  cands.forEach((c, i) => {
    for (const key of keysOf(c, rules)) {
      const seen = owner.get(key);
      if (seen === undefined) owner.set(key, i);
      else parent[findRoot(parent, i)] = findRoot(parent, seen);
    }
  });
  const groups = new Map<number, Candidate[]>();
  cands.forEach((c, i) => {
    const root = findRoot(parent, i);
    groups.set(root, [...(groups.get(root) ?? []), c]);
  });
  return [...groups.values()].map((members) => {
    const representative = [...members].sort(compareRepresentative)[0] as Candidate;
    const normalized = normalizeUrl(representative.url) ?? representative.url;
    return { id: `c-${urlHash(normalized)}`, representative, members };
  });
}

const sumField = (list: readonly Candidate[], f: keyof CandidateMetrics): number | undefined => {
  const values = list.map((c) => c.metrics[f]).filter((v): v is number => typeof v === "number");
  return values.length === 0 ? undefined : values.reduce((a, b) => a + b, 0);
};

/** 묶음 전체 반응 합산. 값이 하나도 없는 필드는 만들지 않는다. */
export function mergeMetrics(members: readonly Candidate[]): CandidateMetrics {
  const out: Record<string, number> = {};
  for (const f of ["stars", "points", "comments", "views", "likes"] as const) {
    const v = sumField(members, f);
    if (v !== undefined) out[f] = v;
  }
  return out;
}

/** 독립 출처 수: 구성원의 서로 다른 source 이름 수 */
export function independentSourceCount(members: readonly Candidate[]): number {
  return new Set(members.map((m) => m.source)).size;
}

export function hnMaxPoints(members: readonly Candidate[]): number {
  return members.filter((m) => m.source === "hackernews").reduce((mx, m) => Math.max(mx, m.metrics.points ?? 0), 0);
}
