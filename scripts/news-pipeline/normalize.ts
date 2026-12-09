// 완전 중복 제거와 규칙 필터(비용 0 단계). 입력을 바꾸지 않고 새 배열을 돌려준다.
import { withEditorFields } from "./editor-fields";
import { normalizeUrl, urlHash } from "./url";
import type { Candidate, Period, SourceKind } from "./types";

export const DROP_REASONS = [
  "duplicate",
  "out_of_period",
  "below_threshold",
  "unsupported_language",
  "invalid_date",
] as const;
export type DropReason = (typeof DROP_REASONS)[number];

export interface FilterOptions {
  /** 종류별 최소 반응 값. 없는 종류는 임계 없음. */
  readonly minReaction: Readonly<Partial<Record<SourceKind, number>>>;
  readonly languages: readonly string[];
}

export const DEFAULT_FILTER_OPTIONS: FilterOptions = {
  minReaction: { community: 30, code: 50, video: 1000 },
  languages: ["en", "ko", "und"],
};

export interface FilterResult {
  readonly kept: readonly Candidate[];
  readonly dropped: Readonly<Record<string, number>>;
}

/** 종류별 반응 값: community=points+comments, code=stars, video=views, 그 밖은 0 */
export function reactionValue(c: Candidate): number {
  const m = c.metrics;
  if (c.kind === "community") return (m.points ?? 0) + (m.comments ?? 0);
  if (c.kind === "code") return m.stars ?? 0;
  if (c.kind === "video") return m.views ?? 0;
  return 0;
}

function metricsMagnitude(c: Candidate): number {
  return Object.values(c.metrics).reduce<number>((sum, v) => sum + (v ?? 0), 0);
}

/**
 * 커뮤니티 글은 같은 URL의 공식 글과 합치지 않고 따로 둔다.
 * 묶기 단계(cluster.ts)가 교차 언급·반응으로 합산해야 하기 때문이다.
 */
function dedupeKey(c: Candidate): string {
  const normalized = normalizeUrl(c.url) ?? c.url;
  return `${c.kind === "community" ? "community:" : ""}${urlHash(normalized)}`;
}

/** 두 후보 중 남길 쪽: metrics가 큰 쪽, 같으면 tier가 낮은(더 신뢰하는) 쪽, 그래도 같으면 먼저 온 쪽 */
function preferred(a: Candidate, b: Candidate): Candidate {
  const ma = metricsMagnitude(a);
  const mb = metricsMagnitude(b);
  if (mb > ma) return b;
  if (mb < ma) return a;
  return b.tier < a.tier ? b : a;
}

/** 정규화 URL 해시가 같은 후보를 하나로 합친다. 결과 순서는 각 키가 처음 나온 순서. */
export function dedupeExact(cands: readonly Candidate[]): Candidate[] {
  const byKey = new Map<string, Candidate>();
  for (const c of cands) {
    const key = dedupeKey(c);
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, c);
      continue;
    }
    const winner = preferred(prev, c);
    byKey.set(key, withEditorFields(winner, [prev, c]));
  }
  return [...byKey.values()];
}

function exemptFromThreshold(c: Candidate): boolean {
  return c.kind === "manual" || (c.kind === "official" && c.tier === 1);
}

function judge(c: Candidate, period: Period, opts: FilterOptions): DropReason | null {
  const t = Date.parse(c.publishedAt);
  if (Number.isNaN(t)) return "invalid_date";
  if (t < period.start.getTime() || t > period.end.getTime()) return "out_of_period";
  if (!opts.languages.includes(c.language)) return "unsupported_language";
  const min = opts.minReaction[c.kind];
  if (min !== undefined && !exemptFromThreshold(c) && reactionValue(c) < min) {
    return "below_threshold";
  }
  return null;
}

export function ruleFilter(
  cands: readonly Candidate[],
  period: Period,
  opts: FilterOptions = DEFAULT_FILTER_OPTIONS,
): FilterResult {
  const kept: Candidate[] = [];
  const counts: Record<string, number> = Object.fromEntries(DROP_REASONS.map((r) => [r, 0]));
  for (const c of cands) {
    const reason = judge(c, period, opts);
    if (reason === null) kept.push(c);
    else counts[reason] = (counts[reason] ?? 0) + 1;
  }
  return { kept, dropped: counts };
}
