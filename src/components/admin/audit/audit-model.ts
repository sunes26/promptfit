import { parseInboxQuery } from "../inbox/inbox-model";

export type AuditCategory = "all" | "report" | "board" | "sanction" | "settings" | "inbox";

export const AUDIT_CATEGORIES: readonly { value: AuditCategory; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "report", label: "신고" },
  { value: "board", label: "게시판" },
  { value: "sanction", label: "제재" },
  { value: "settings", label: "설정" },
  { value: "inbox", label: "문의·제보" },
];

/** 분류 → 동작 이름 앞부분(`report.`처럼 점까지). 전체는 비어 있다. */
const CATEGORY_PREFIXES: Readonly<Record<AuditCategory, readonly string[]>> = {
  all: [],
  report: ["report."],
  board: ["post.", "comment."],
  sanction: ["member.", "sanction."],
  settings: ["settings.", "banned_word.", "retention."],
  inbox: ["inbox."],
};

export function categoryPrefixes(category: AuditCategory): readonly string[] {
  return CATEGORY_PREFIXES[category];
}

export function parseAuditCategory(value: string | undefined): AuditCategory {
  return AUDIT_CATEGORIES.some((c) => c.value === value) ? (value as AuditCategory) : "all";
}

export const parseAuditQuery = parseInboxQuery;

const KST_OFFSET_MS = 9 * 60 * 60_000;

/** "12.09 12:31" (한국 시간). */
export function auditTime(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const d = new Date(t + KST_OFFSET_MS);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}.${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

const STATUS_VERB: Readonly<Record<string, string>> = { visible: "복구", hidden: "숨김", deleted: "삭제" };

const FIXED_LABEL: Readonly<Record<string, string>> = {
  "member.warn": "회원 경고",
  "member.write_ban": "글쓰기 정지",
  "member.unban": "정지 해제",
  "member.set_role": "권한 변경",
  "settings.update": "설정 변경",
  "banned_word.add": "금칙어 추가",
  "banned_word.remove": "금칙어 삭제",
  "report.resolved": "신고 해결",
  "report.dismissed": "신고 기각",
  "inbox.set_status": "처리 상태 변경",
  "post.auto_hide": "자동 숨김",
  "comment.auto_hide": "자동 숨김",
  "post.set_pinned": "글 고정 변경",
  "retention.purge": "보관 기간 정리",
};

export interface AuditActionInput {
  readonly action: string;
  readonly targetType: string;
  readonly after: Readonly<Record<string, unknown>> | null;
}

/** 동작 한 줄 이름. 모르는 동작은 이름을 그대로 보여 준다. */
export function auditActionLabel({ action, targetType, after }: AuditActionInput): string {
  if (action === "post.set_status" || action === "comment.set_status") {
    const kind = targetType === "comment" ? "댓글" : "글";
    const status = typeof after?.status === "string" ? STATUS_VERB[after.status] : undefined;
    return status ? `${kind} ${status}` : `${kind} 상태 변경`;
  }
  return FIXED_LABEL[action] ?? action;
}

export function auditTargetLabel(targetType: string, targetId: string): string {
  if (targetType === "post") return `글 #${targetId}`;
  if (targetType === "comment") return `댓글 #${targetId}`;
  if (targetType === "system") return "시스템";
  if (targetType === "setting") return targetId === "features" ? "기능 스위치" : "공지 배너";
  if (targetType === "banned_word") return `금칙어 #${targetId}`;
  if (targetType === "member") return `회원 ${targetId.slice(0, 6)}`;
  return targetType ? `${targetType} ${targetId}` : targetId;
}

export type AuditTone = "danger" | "accent" | "success" | "neutral";

export function auditActionTone(action: string): AuditTone {
  if (action.endsWith("auto_hide") || action === "post.set_status" || action === "comment.set_status") return "danger";
  if (action.startsWith("report.")) return "accent";
  if (action === "inbox.set_status") return "success";
  return "neutral";
}

const FORMULA_START = /^[=+\-@\t\r]/;

/** CSV 한 칸. 엑셀 수식으로 읽히는 시작 문자는 앞에 '를 붙이고, 따옴표로 감싼다. */
export function csvCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function csvRow(cells: readonly string[]): string {
  return cells.map(csvCell).join(",");
}

export const CSV_HEADER = ["시각(KST)", "주체", "동작", "대상", "사유", "자동 여부"] as const;
export const CSV_MAX_ROWS = 5000;
