/**
 * MCP·스킬 목록 화면이 같이 쓰는 카드 모양과 순수 함수(필터·정렬·개수).
 * 서버(데이터 읽기)와 클라이언트(필터 화면) 양쪽에서 쓰므로 server-only를 넣지 않는다.
 */

export type CatalogOrigin = "official" | "community";
export type CatalogSort = "popular" | "stars" | "name";

export interface CatalogTag {
  label: string;
  /** 점 색 클래스. 예: bg-tool-claude (로고가 없을 때) */
  dot: string;
  /** 로고를 보여 줄 도구(chatgpt·claude·gemini). 없으면 점 */
  logo?: "chatgpt" | "claude" | "gemini";
}

export type CatalogLevel = "beginner" | "intermediate" | "advanced" | "expert";

export interface CatalogDetails {
  forWho: string;
  can: string[];
  steps: string[];
  result: string;
  before: string[];
  firstPrompt: string;
  firstHint: string;
  check: string | null;
  updated: string;
}

export interface CatalogSimilar {
  slug: string;
  name: string;
  subtitle: string;
  description: string;
}

export type SupportTool = "claude" | "chatgpt" | "gemini";
export type SupportStatus = "free" | "yes" | "paid" | "work" | "mobile" | "english" | "region" | "no";

/** 커넥터 카드의 AI별 지원 칸 */
export interface CatalogSupport {
  tool: SupportTool;
  status: SupportStatus;
  /** 칸에 보이는 짧은 말. 예: 가능, 유료, 없음 */
  label: string;
  /** 상세 탭에서 그 AI 메뉴에 띄울 앱 이름(없으면 카드 이름) */
  app: string | null;
  note: string | null;
}

export const SUPPORT_LABEL: Record<SupportStatus, string> = {
  // free·yes는 화면에서 같은 "가능"으로 보인다. 무료 여부는 상태값으로 남겨 "무료 요금제에서 되는 것만" 필터에 쓴다.
  free: "가능",
  yes: "가능",
  paid: "유료",
  work: "회사 계정",
  mobile: "모바일 앱",
  english: "한국어 안 됨",
  region: "미국만",
  no: "없음",
};

export interface CatalogCardData {
  slug: string;
  name: string;
  /** 이름 옆 작은 글씨(MCP: 연결 방식, 스킬: 영문 이름) */
  subtitle: string;
  category: string;
  description: string;
  example: string;
  origin: CatalogOrigin;
  /** "github/github-mcp-server · ★ 3.4만" 또는 "앱 설정에서 바로 연결" */
  sourceLabel: string;
  /** 저장소 라이선스(확인된 것만). 예: MIT */
  license: string | null;
  tags: CatalogTag[];
  href: string;
  external: boolean;
  /** Claude Code에 붙여 넣으면 설치해 주는 부탁 문장. 설정 화면에서 연결하는 공식 커넥터는 null */
  installPrompt: string | null;
  /** 누구에게 맞는지(화면에는 안 보이고 추천 순서에만 쓴다) */
  level: CatalogLevel | null;
  /** 상세 탭 내용(스킬·MCP). 목록 화면에서는 null이고, 서랍이 열릴 때 detailsUrl에서 받아 온다 */
  details: CatalogDetails | null;
  /** details를 받아 올 JSON 주소(스킬·MCP). 커넥터는 null */
  detailsUrl: string | null;
  /** 같은 분류의 다른 항목(최대 2개) */
  similar: CatalogSimilar[];
  /** 커넥터만: Claude·ChatGPT·Gemini별 지원 여부 */
  support: CatalogSupport[] | null;
  /** 로고 이미지 경로(커넥터만). 예: /img/connectors/gmail.svg */
  icon: string | null;
  /** 검색에만 쓰는 상세 글(화면에는 안 보임). 이름·설명 밖의 말로도 찾게 한다. 스킬·MCP 목록 화면에서는 빈 문자열이고, 검색할 때 /api/catalog/search/<kind>에서 받아 온다 */
  searchText: string;
  /** 마지막 업데이트 뒤 6개월 이상 지났으면 그 개월 수, 아니면 null */
  staleMonths: number | null;
  /** 필터 묶음 id → 이 카드가 가진 값들 */
  facets: Record<string, string[]>;
  stars: number | null;
  /** 데이터 파일 순서(많이 쓰는 순) */
  order: number;
}

export interface CatalogQuery {
  category: string | null;
  query: string;
  /** 묶음 id → 고른 값. 묶음 안은 "또는", 묶음끼리는 "그리고" */
  facets: Record<string, readonly string[]>;
}

export interface CategoryCount {
  name: string;
  count: number;
}

export const ORIGIN_LABEL: Record<CatalogOrigin, string> = {
  official: "공식",
  community: "커뮤니티",
};

/** 18.4만, 4.7천처럼 짧게. 소수점 아래가 0이면 뗀다. */
export function formatStars(n: number): string {
  const short = (value: number, unit: string): string => `${Number(value.toFixed(1))}${unit}`;
  if (n >= 10_000) return short(n / 10_000, "만");
  if (n >= 1_000) return short(n / 1_000, "천");
  return String(n);
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "");
}

/** 2026-10-16 → 10월 16일 */
export function formatUpdated(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일`;
}

/** 2025-10-17 → 2025년 10월 17일 */
export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

/** from부터 to까지 꽉 찬 달 수(달력 기준). 날짜는 YYYY-MM-DD */
export function monthsBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
}

export type LicenseKind = "standard" | "none" | "unclear";

/** 라이선스 문구가 표준인지, 없는지, 직접 확인해야 하는지 */
export function licenseKind(license: string | null): LicenseKind | null {
  if (license === null) return null;
  if (license === "없음") return "none";
  if (license === "미확인" || license.startsWith("기타")) return "unclear";
  return "standard";
}

function sharedFacetCount(a: CatalogCardData, b: CatalogCardData): number {
  return Object.entries(a.facets).reduce((sum, [group, values]) => {
    if (group === "category") return sum;
    const other = b.facets[group] ?? [];
    return sum + values.filter((v) => other.includes(v)).length;
  }, 0);
}

function similarScore(self: CatalogCardData, other: CatalogCardData): number {
  return (
    (other.category === self.category ? 10 : 0) +
    sharedFacetCount(self, other) * 2 +
    (self.level !== null && self.level === other.level ? 1 : 0)
  );
}

/** 같은 분류를 먼저, 모자라면 같은 도구·플랫폼을 쓰는 다른 분류에서 최대 max개 고른다 */
export function similarOf(items: readonly CatalogCardData[], slug: string, max = 3): CatalogSimilar[] {
  const self = items.find((i) => i.slug === slug);
  if (!self) return [];
  return items
    .filter((i) => i.slug !== slug)
    .map((item) => ({ item, score: similarScore(self, item) }))
    .filter(({ score }) => score >= 2)
    .sort(
      (a, b) =>
        b.score - a.score || (b.item.stars ?? -1) - (a.item.stars ?? -1) || a.item.order - b.item.order,
    )
    .slice(0, max)
    .map(({ item: { slug: s, name, subtitle, description } }) => ({ slug: s, name, subtitle, description }));
}

/**
 * 필터·검색. extraText(슬러그 → 상세 검색 글)는 목록 화면이 나중에 받아 온 글이다.
 * 있으면 그 글에서도 찾고, 없어도 이름·설명 같은 기본 칸으로는 찾는다.
 */
export function filterCatalog(
  items: readonly CatalogCardData[],
  q: CatalogQuery,
  extraText?: Readonly<Record<string, string>>,
): CatalogCardData[] {
  const needle = normalize(q.query);
  return items.filter((item) => {
    if (q.category && item.category !== q.category) return false;
    for (const [group, wanted] of Object.entries(q.facets)) {
      if (wanted.length === 0) continue;
      const have = item.facets[group] ?? [];
      if (!wanted.some((v) => have.includes(v))) return false;
    }
    if (!needle) return true;
    const extra = extraText && Object.hasOwn(extraText, item.slug) ? extraText[item.slug] : "";
    return [item.name, item.subtitle, item.description, item.category, item.sourceLabel, item.searchText, extra].some(
      (t) => normalize(t).includes(needle),
    );
  });
}

export function sortCatalog(items: readonly CatalogCardData[], sort: CatalogSort): CatalogCardData[] {
  const copy = [...items];
  if (sort === "name") return copy.sort((a, b) => a.name.localeCompare(b.name, "ko"));
  if (sort === "stars") return copy.sort((a, b) => (b.stars ?? -1) - (a.stars ?? -1) || a.order - b.order);
  return copy.sort((a, b) => a.order - b.order);
}

export function countByCategory(items: readonly CatalogCardData[], order: readonly string[]): CategoryCount[] {
  return order
    .map((name) => ({ name, count: items.filter((i) => i.category === name).length }))
    .filter((c) => c.count > 0);
}
