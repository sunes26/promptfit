import type { DashboardStats, RecentAction } from "@/lib/admin/queries";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;
const KST_OFFSET_MS = 9 * 60 * 60_000;

/** "오늘(12월 9일 수요일) 기준…" 에 들어가는 한국 날짜. */
export function koreanDateLabel(nowMs: number): string {
  const d = new Date(nowMs + KST_OFFSET_MS);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WEEKDAYS[d.getUTCDay()]}요일`;
}

/** 한국 시간 HH:mm. */
export function koreanClock(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const d = new Date(t + KST_OFFSET_MS);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export function deltaLabel(today: number, yesterday: number): string {
  const diff = today - yesterday;
  if (diff === 0) return "어제와 같아요";
  return `어제보다 ${diff > 0 ? "+" : ""}${diff}`;
}

export interface StatCardModel {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly sub: string;
  readonly href?: string;
  readonly highlight?: boolean;
}

export function primaryCards(
  open: { reports: number; contact: number; errorReports: number; courseRequests: number },
  stats: DashboardStats,
  autoHidden: number,
): readonly StatCardModel[] {
  return [
    {
      key: "reports",
      label: "미처리 신고",
      value: open.reports,
      sub: `오늘 +${stats.reportsToday} · 자동 숨김 ${autoHidden}건`,
      href: "/admin/reports",
      highlight: open.reports > 0,
    },
    {
      key: "contact",
      label: "새 문의",
      value: open.contact,
      sub: `24시간 넘은 문의 ${stats.contactOverdue}건`,
      href: "/admin/inbox/contact",
    },
    {
      key: "errors",
      label: "새 오류 제보",
      value: open.errorReports,
      sub: `오늘 +${stats.errorsToday}`,
      href: "/admin/inbox/error-reports",
    },
    {
      key: "requests",
      label: "새 강의 요청",
      value: open.courseRequests,
      sub: "처리 대기 중인 요청",
      href: "/admin/inbox/course-requests",
    },
  ];
}

export function secondaryCards(stats: DashboardStats): readonly StatCardModel[] {
  return [
    {
      key: "signups",
      label: "오늘 신규 가입",
      value: stats.signupsToday,
      sub: deltaLabel(stats.signupsToday, stats.signupsYesterday),
    },
    { key: "posts", label: "오늘 새 글", value: stats.postsToday, sub: "게시판 기준" },
    {
      key: "comments",
      label: "오늘 새 댓글",
      value: stats.commentsToday,
      sub: `신고된 댓글 ${stats.reportedCommentsOpen}건`,
    },
    {
      key: "bans",
      label: "열린 제재",
      value: stats.activeBans,
      sub: `7일 안에 끝나는 제재 ${stats.bansEnding7d}건`,
    },
  ];
}

const ACTION_LABEL: Readonly<Record<string, string>> = {
  "report.resolved": "신고 해결",
  "report.dismissed": "신고 기각",
  "inbox.set_status": "수신함 상태 변경",
  "post.auto_hide": "자동 숨김",
  "comment.auto_hide": "자동 숨김",
};

function targetLabel(type: string, id: string): string {
  const kind = type === "post" ? "글" : type === "comment" ? "댓글" : "";
  return kind ? `${kind} #${id}` : type ? `${type} ${id}` : "";
}

/** 감사 로그 한 줄 → "글 #471 숨김" 같은 짧은 문장. 모르는 동작은 동작 이름을 그대로 보여 준다. */
export function actionSummary(
  row: Pick<RecentAction, "action" | "targetType" | "targetId">,
): string {
  const target = targetLabel(row.targetType, row.targetId);
  const fixed = ACTION_LABEL[row.action];
  if (fixed) return target ? `${target} ${fixed}` : fixed;
  if (row.action === "post.set_status" || row.action === "comment.set_status") {
    return `${target} 상태 변경`;
  }
  return target ? `${target} ${row.action}` : row.action;
}

/** 시스템 상태 한 줄. */
export interface StatusLine {
  readonly label: string;
  readonly value: string;
  readonly tone: "success" | "neutral" | "danger";
}

export function ga4Line(measurementId: string | undefined): StatusLine {
  const connected = Boolean(measurementId && /^G-[A-Z0-9]{4,20}$/.test(measurementId));
  return {
    label: "GA4 연동",
    value: connected ? "연결됨" : "미연결",
    tone: connected ? "success" : "neutral",
  };
}

export function newsLine(publishedAt: string | null, slug: string | null, nowMs: number): StatusLine {
  if (!publishedAt || !slug) return { label: "마지막 뉴스 발행", value: "없음", tone: "neutral" };
  const t = Date.parse(publishedAt);
  const days = Number.isNaN(t) ? null : Math.max(0, Math.floor((nowMs - t) / 86_400_000));
  return {
    label: "마지막 뉴스 발행",
    value: days === null ? slug : `${slug} · ${days}일 전`,
    tone: "neutral",
  };
}
