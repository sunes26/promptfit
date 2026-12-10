import { formatKstDate } from "@/lib/date/kst";

/** 알림 설정. profiles의 notify_* 열과 1:1로 맞는다(0006_account_settings). */

export type NotificationKey = "news" | "content" | "comment";

export type NotificationPrefs = Readonly<Record<NotificationKey, boolean>>;

export const NOTIFICATION_ITEMS: ReadonlyArray<{
  key: NotificationKey;
  column: "notify_news" | "notify_content" | "notify_comment";
  title: string;
  description: string;
}> = [
  {
    key: "news",
    column: "notify_news",
    title: "뉴스 브리핑 메일",
    description: "매주 월요일, 새 AI 소식을 정리해서 보낼 예정이에요.",
  },
  {
    key: "content",
    column: "notify_content",
    title: "새 코스·가이드 알림",
    description: "새 강의나 가이드가 올라오면 알릴 예정이에요.",
  },
  {
    key: "comment",
    column: "notify_comment",
    title: "내 글에 댓글이 달리면",
    description: "내가 쓴 글에 새 댓글이 달리면 알릴 예정이에요.",
  },
];

/** 가입한 사람은 아무것도 켜지 않은 상태로 시작한다(메일 수신은 동의가 있어야 한다). */
export const DEFAULT_PREFS: NotificationPrefs = { news: false, content: false, comment: false };

export const NOTIFICATION_COLUMNS = NOTIFICATION_ITEMS.map((i) => i.column).join(", ");

interface PrefsRow {
  notify_news?: boolean | null;
  notify_content?: boolean | null;
  notify_comment?: boolean | null;
}

/** DB 행을 화면용 값으로. 비어 있으면 꺼짐으로 읽는다. */
export function toPrefs(row: PrefsRow | null | undefined): NotificationPrefs {
  return {
    news: row?.notify_news === true,
    content: row?.notify_content === true,
    comment: row?.notify_comment === true,
  };
}

export function withPref(prefs: NotificationPrefs, key: NotificationKey, value: boolean): NotificationPrefs {
  return { ...prefs, [key]: value };
}

/**
 * 알림을 켜거나 끈 직후 보여 주는 처리 결과 한 줄. 광고성(뉴스·새 코스)은 수신 동의/철회로,
 * 댓글 알림은 광고가 아니라서 켜짐/꺼짐 저장으로 알린다.
 */
export function consentResultLine(key: NotificationKey, title: string, next: boolean, now: Date = new Date()): string {
  if (key === "comment") return `${title} ${next ? "켜짐" : "꺼짐"}으로 저장했어요`;
  return `프롬핏 · ${formatKstDate(now)} · ${title} 수신 ${next ? "동의" : "철회"} 처리 완료`;
}
