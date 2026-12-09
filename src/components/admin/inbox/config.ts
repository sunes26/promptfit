import { CONTACT_CATEGORIES } from "@/lib/contact-shared";
import { ERROR_REPORT_CATEGORIES } from "@/lib/error-report-shared";
import type { Tone } from "@/components/admin/primitives";
import type { InboxKind } from "@/lib/admin/types";

export interface StatusOption {
  readonly value: string;
  readonly label: string;
}

export interface InboxConfig {
  readonly kind: InboxKind;
  readonly basePath: string;
  readonly title: string;
  readonly description: string;
  readonly statuses: readonly StatusOption[];
  readonly headers: readonly string[];
}

export const INBOX_CONFIGS: Readonly<Record<InboxKind, InboxConfig>> = {
  error_report: {
    kind: "error_report",
    basePath: "/admin/inbox/error-reports",
    title: "오류 제보",
    description: "가이드·강의 글이 틀렸다는 제보예요.",
    statuses: [
      { value: "new", label: "새 제보" },
      { value: "triaged", label: "확인 중" },
      { value: "fixed", label: "해결" },
      { value: "wontfix", label: "안 고침" },
      { value: "duplicate", label: "중복" },
    ],
    headers: ["페이지", "분류", "마지막 확인일", "내용", "접수", "상태"],
  },
  course_request: {
    kind: "course_request",
    basePath: "/admin/inbox/course-requests",
    title: "강의 요청",
    description: "이런 강의가 있으면 좋겠다는 요청이에요.",
    statuses: [
      { value: "new", label: "새 요청" },
      { value: "planned", label: "계획" },
      { value: "done", label: "완료" },
      { value: "rejected", label: "반려" },
      { value: "duplicate", label: "중복" },
    ],
    headers: ["내용", "도구", "유입", "접수", "상태"],
  },
  contact: {
    kind: "contact",
    basePath: "/admin/inbox/contact",
    title: "문의",
    description: "문의 폼으로 들어온 글이에요. 이메일은 상세에서만 보여요.",
    statuses: [
      { value: "new", label: "새 문의" },
      { value: "in_progress", label: "처리 중" },
      { value: "done", label: "완료" },
      { value: "spam", label: "스팸" },
    ],
    headers: ["분류", "내용", "접수", "상태"],
  },
};

export const ALL_STATUS = "all";
export const DEFAULT_STATUS = "new";

export const SOURCE_LABELS: Readonly<Record<string, string>> = {
  home: "홈",
  courses: "강의 목록",
  "lesson-complete": "강의 끝",
};

function labelOf(list: readonly { value: string; label: string }[], value: string): string {
  return list.find((o) => o.value === value)?.label ?? value;
}

export function statusLabel(kind: InboxKind, status: string): string {
  return labelOf(INBOX_CONFIGS[kind].statuses, status);
}

export function categoryLabel(kind: InboxKind, category: string): string {
  if (kind === "error_report") return labelOf(ERROR_REPORT_CATEGORIES, category);
  if (kind === "contact") return labelOf(CONTACT_CATEGORIES, category);
  return category;
}

export function sourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source;
}

export function statusTone(status: string): Tone {
  if (status === "new") return "accent";
  if (status === "fixed" || status === "done") return "success";
  if (status === "spam") return "danger";
  return "neutral";
}
