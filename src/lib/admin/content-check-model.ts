/** 콘텐츠 점검의 순수 계산. 서버·클라이언트·테스트가 같이 쓴다. */
import { ageInDays } from "@/lib/content/facts.age";

/** 확인일이 이 날수를 넘으면 '오래된 확인일' */
export const STALE_AFTER_DAYS = 90;

export interface ContentPage {
  readonly path: string;
  /** 저장소 안 원고 경로 */
  readonly source: string;
  readonly title: string;
  readonly lastVerified: string;
  readonly links: readonly string[];
  /** 원고의 SCREENSHOT 주석(채워야 할 화면) */
  readonly shotNotes: readonly string[];
}

export type IssueKind = "stale" | "link" | "shot";

export const ISSUE_LABEL: Readonly<Record<IssueKind, string>> = {
  stale: "오래된 확인일",
  link: "링크 깨짐",
  shot: "스크린샷 빠짐",
};

export interface Issue {
  readonly kind: IssueKind;
  readonly page: ContentPage;
  readonly detail: string;
}

const CODE = /```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`/g;
const URL_PATTERN = /https?:\/\/[A-Za-z0-9\-._~:/?#@!$&*+,;=%]+/g;
const SKIP_HOST = /^(localhost|127\.|0\.|10\.|192\.168\.)|(^|\.)example(\.[a-z]+)?$|\.(local|test|invalid)$/;

/** 원고에서 바깥 링크를 뽑는다. 코드 블록 안 주소(API 예시)는 뺀다. */
export function extractLinks(text: string): readonly string[] {
  const found = (text.replace(CODE, " ").match(URL_PATTERN) ?? []).map((u) => u.replace(/[.,;:!?*_]+$/, ""));
  return [...new Set(found)].filter((u) => {
    try {
      const host = new URL(u).hostname;
      return host.includes(".") && !SKIP_HOST.test(host);
    } catch {
      return false;
    }
  });
}

export function extractShotNotes(text: string): readonly string[] {
  return [...text.matchAll(/\{\/\*\s*SCREENSHOT:\s*([\s\S]*?)\s*\*\/\}/g)].map((m) => m[1]);
}

export function buildIssues(pages: readonly ContentPage[], brokenUrls: ReadonlySet<string>, nowMs: number): readonly Issue[] {
  const stale: Issue[] = [];
  const link: Issue[] = [];
  const shot: Issue[] = [];
  for (const page of pages) {
    const days = ageInDays(page.lastVerified, nowMs);
    if (days > STALE_AFTER_DAYS) stale.push({ kind: "stale", page, detail: page.title });
    const broken = page.links.filter((u) => brokenUrls.has(u));
    if (broken.length > 0) link.push({ kind: "link", page, detail: broken.join(", ") });
    if (page.shotNotes.length > 0) shot.push({ kind: "shot", page, detail: page.shotNotes.join(" / ") });
  }
  return [...stale.sort((a, b) => a.page.lastVerified.localeCompare(b.page.lastVerified)), ...link, ...shot];
}
