// 후보 목록(5.7): 하한 점수 이상이거나 수동 제출·신기술인 후보 중 카테고리별 상위 N건 + 수동 제출 전부 + 신기술 전부.
// 이미지 하드 필터: 탐지 결과가 none/error인 후보는 제외한다(에디터가 important로 표시한 수동 제출만 예외).
// video-only(쓸 만한 이미지는 없고 영상만 있음)는 제외하지 않고 needsImageSearch로 남긴다(영상 한 장면을 캡처해 쓸 수 있다).
import type { ReportEntry } from "./analyze";
import type { ImageProbe } from "./media/probe-rules";

/** 하한 점수(초안, 설계안 2.2). 4주 운영 뒤 보정한다. */
export const MIN_SCORE = 35;
export const DEFAULT_PER_CATEGORY = 8;

export interface ShortlistRow extends ReportEntry {
  /** 후보 목록 묶음. category 값 그대로, unknown은 "미분류" 묶음 */
  readonly group: string;
  /** 원문 이미지 탐지 결과(탐지하지 않았으면 없음) */
  readonly imageProbe?: ImageProbe;
  /** important 표시라 이미지 없이 남겼거나 영상만 있는 후보: 에디터가 이미지를 찾거나 영상 한 장면을 캡처해 manual JSON의 imageUrl에 적어야 한다 */
  readonly needsImageSearch?: boolean;
}

export type ImageExclusionReason = "no-image" | "image-probe-error";

export interface ExcludedForImage {
  readonly rank: number;
  readonly title: string;
  readonly url: string;
  readonly reason: ImageExclusionReason;
  /** 탐지 사유 원문(예: HTTP 503) */
  readonly detail?: string;
}

export interface ShortlistOptions {
  readonly perCategory?: number;
  readonly minScore?: number;
  /** 후보 URL -> 이미지 탐지 결과. 없으면 이미지 필터를 적용하지 않는다. */
  readonly probes?: ReadonlyMap<string, ImageProbe>;
}

export interface ShortlistResult {
  readonly rows: ShortlistRow[];
  readonly excludedForImage: ExcludedForImage[];
}

const eligible = (e: ReportEntry, min: number): boolean => e.score.total >= min || e.manual || e.isNewTech;

/** 후보 목록 입력 후보(= 이미지 탐지 대상). 입력 순서를 유지한다. */
export function eligibleEntries(
  entries: readonly ReportEntry[],
  minScore: number = MIN_SCORE,
): ReportEntry[] {
  return entries.filter((e) => eligible(e, minScore));
}

type Verdict =
  | { readonly kind: "keep"; readonly probe?: ImageProbe; readonly needsImageSearch?: true }
  | { readonly kind: "exclude"; readonly excluded: ExcludedForImage };

/** 이미지 필터 규칙(순수 함수). 탐지 결과가 없는 후보는 보수적으로 남긴다. */
function judge(e: ReportEntry, probes: ReadonlyMap<string, ImageProbe> | undefined): Verdict {
  const probe = probes?.get(e.candidate.url);
  if (!probe || probe.status === "found") return probe ? { kind: "keep", probe } : { kind: "keep" };
  // 영상만 있는 후보는 수동·중요 표시 여부와 무관하게 남기고 에디터가 영상 한 장면을 이미지로 쓰게 한다.
  if (probe.status === "video-only") return { kind: "keep", probe, needsImageSearch: true };
  if (e.candidate.important === true) return { kind: "keep", probe, needsImageSearch: true };
  // 수동 제출은 사람이 직접 고른 소식이다: 페이지를 못 연 것(error)만으로는 빼지 않고 상태를 남긴다(에디터가 직접 확인).
  if (e.manual && probe.status === "error") return { kind: "keep", probe };
  const reason: ImageExclusionReason = probe.status === "error" ? "image-probe-error" : "no-image";
  return {
    kind: "exclude",
    excluded: { rank: e.rank, title: e.candidate.title, url: e.candidate.url, reason, detail: probe.reason },
  };
}

/** entries는 이미 점수순(rank 오름차순)이라고 가정하지 않고 rank로 정렬한다. 입력은 바꾸지 않는다. */
export function buildShortlistWithImages(
  entries: readonly ReportEntry[],
  opts: ShortlistOptions = {},
): ShortlistResult {
  const per = Math.max(1, opts.perCategory ?? DEFAULT_PER_CATEGORY);
  const min = opts.minScore ?? MIN_SCORE;
  const ordered = [...eligibleEntries(entries, min)].sort((a, b) => a.rank - b.rank);
  const verdicts = new Map(ordered.map((e) => [e, judge(e, opts.probes)] as const));
  const excludedForImage: ExcludedForImage[] = [];
  const survivors: ReportEntry[] = [];
  for (const e of ordered) {
    const v = verdicts.get(e) as Verdict;
    if (v.kind === "exclude") excludedForImage.push(v.excluded);
    else survivors.push(e);
  }
  const taken = new Map<string, number>();
  const picked = new Set<ReportEntry>();
  for (const e of survivors) {
    const n = taken.get(e.category) ?? 0;
    if (n < per || e.manual || e.isNewTech) {
      picked.add(e);
      taken.set(e.category, n + 1);
    }
  }
  const rows = survivors
    .filter((e) => picked.has(e))
    .map((e): ShortlistRow => {
      const v = verdicts.get(e) as Extract<Verdict, { kind: "keep" }>;
      return {
        ...e,
        group: e.category,
        ...(v.probe ? { imageProbe: v.probe } : {}),
        ...(v.needsImageSearch ? { needsImageSearch: true } : {}),
      };
    });
  return { rows, excludedForImage };
}

export function buildShortlist(entries: readonly ReportEntry[], opts: ShortlistOptions = {}): ShortlistRow[] {
  return buildShortlistWithImages(entries, opts).rows;
}
