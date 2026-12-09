import type { ReportTargetRow } from "@/lib/admin/queries";
import type { ReportTargetType } from "@/lib/admin/types";

export const REASON_LABEL: Readonly<Record<string, string>> = {
  spam: "스팸",
  abuse: "욕설·비방",
  inappropriate: "부적절",
  privacy: "개인정보",
  other: "기타",
};

export type ReportView = "open" | "auto" | "resolved" | "dismissed";
export const REPORT_VIEWS: readonly ReportView[] = ["open", "auto", "resolved", "dismissed"];

/** 검색어: 앞뒤 공백 제거, 100자 제한. */
export const MAX_REPORT_QUERY = 100;
export function parseReportQuery(value: string | undefined): string {
  return (value ?? "").trim().slice(0, MAX_REPORT_QUERY);
}

export interface ReportTargetRef {
  readonly type: ReportTargetType;
  readonly id: number;
}

export function reasonLabel(reason: string): string {
  return REASON_LABEL[reason] ?? REASON_LABEL.other;
}

/** 개인정보 신고가 하나라도 있으면 대표 사유보다 우선한다. */
export function rowReason(row: Pick<ReportTargetRow, "privacyCount" | "topReason">): string {
  return row.privacyCount > 0 ? "privacy" : row.topReason;
}

export type RowStatus = "autoHidden" | "pending" | "done";

export function rowStatus(row: Pick<ReportTargetRow, "autoHidden" | "hasOpen">): RowStatus {
  if (row.autoHidden) return "autoHidden";
  return row.hasOpen ? "pending" : "done";
}

export const ROW_STATUS_LABEL: Readonly<Record<RowStatus, string>> = {
  autoHidden: "자동 숨김",
  pending: "검토 대기",
  done: "처리됨",
};

/** `post:123` / `comment:45` → 참조. 형식이 틀리면 null. */
export function parseTarget(value: string | undefined): ReportTargetRef | null {
  if (!value) return null;
  const match = /^(post|comment):(\d{1,12})$/.exec(value);
  if (!match) return null;
  const id = Number(match[2]);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return { type: match[1] as ReportTargetType, id };
}

export function targetKey(ref: ReportTargetRef): string {
  return `${ref.type}:${ref.id}`;
}

export function boardHref(postId: number | null): string | null {
  if (postId === null || postId < 1) return null;
  return `/board/${postId}`;
}

export function targetSummary(row: Pick<ReportTargetRow, "targetTitle" | "targetExcerpt">): string {
  const text = (row.targetTitle ?? "").trim() || row.targetExcerpt.trim();
  return text || "(내용 없음)";
}

export function targetSub(row: Pick<ReportTargetRow, "targetType" | "targetId" | "authorNickname">): string {
  const kind = row.targetType === "post" ? "글" : "댓글";
  return `${kind} #${row.targetId} · ${row.authorNickname ?? "알 수 없음"}`;
}
