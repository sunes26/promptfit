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
  /** 상세 탭 내용(스킬만) */
  details: CatalogDetails | null;
  /** 같은 분류의 다른 항목(최대 2개) */
  similar: CatalogSimilar[];
  /** 커넥터만: Claude·ChatGPT·Gemini별 지원 여부 */
  support: CatalogSupport[] | null;
  /** 로고 이미지 경로(커넥터만). 예: /img/connectors/gmail.svg */
  icon: string | null;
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

/** 같은 분류의 다른 항목을 데이터 순서대로 최대 max개 고른다 */
export function similarOf(items: readonly CatalogCardData[], slug: string, max = 2): CatalogSimilar[] {
  const self = items.find((i) => i.slug === slug);
  if (!self) return [];
  return items
    .filter((i) => i.slug !== slug && i.category === self.category)
    .slice(0, max)
    .map(({ slug: s, name, subtitle, description }) => ({ slug: s, name, subtitle, description }));
}

export function filterCatalog(items: readonly CatalogCardData[], q: CatalogQuery): CatalogCardData[] {
  const needle = normalize(q.query);
  return items.filter((item) => {
    if (q.category && item.category !== q.category) return false;
    for (const [group, wanted] of Object.entries(q.facets)) {
      if (wanted.length === 0) continue;
      const have = item.facets[group] ?? [];
      if (!wanted.some((v) => have.includes(v))) return false;
    }
    if (!needle) return true;
    return [item.name, item.subtitle, item.description, item.category, item.sourceLabel].some((t) =>
      normalize(t).includes(needle),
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
