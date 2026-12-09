import type { InboxKind } from "@/lib/admin/types";

export const MAX_INBOX_QUERY = 100;

/** 검색어: 앞뒤 공백 제거, 100자 제한. PostgREST 필터 문법에 쓰이는 문자는 뺀다. */
export function parseInboxQuery(value: string | undefined): string {
  return (value ?? "")
    .replace(/[,()*%_\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_INBOX_QUERY);
}

/** 검색을 지원하는 수신함. 문의는 본문에 개인 이야기가 많아 검색을 열지 않는다. */
export function supportsSearch(kind: InboxKind): boolean {
  return kind !== "contact";
}

export const SEARCH_PLACEHOLDER: Readonly<Record<InboxKind, string>> = {
  error_report: "경로·내용 검색",
  course_request: "요청 내용 검색",
  contact: "",
};

export interface ToolCount {
  readonly tool: string;
  readonly n: number;
}

/** 막대 길이(0~100). 가장 많은 도구를 100으로 본다. */
export function barPercent(n: number, max: number): number {
  if (max <= 0 || n <= 0) return 0;
  return Math.max(4, Math.round((n / max) * 100));
}

export function statusCount(counts: Readonly<Record<string, number>>, status: string): number {
  return counts[status] ?? 0;
}

export function totalCount(counts: Readonly<Record<string, number>>): number {
  return Object.values(counts).reduce((a, b) => a + b, 0);
}
