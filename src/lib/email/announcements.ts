/**
 * '새 코스·가이드 알림'으로 알릴 콘텐츠 목록. 콘텐츠는 파일로 배포되어 "발행 시각"이 따로 없으므로,
 * 새 강의·가이드를 공개할 때 여기에 한 줄을 추가한다(맨 앞에, 최신순).
 * 매주 월요일 10시(KST) 크론이 announcedOn이 지난 7일 안인 항목을 묶어 한 통으로 보낸다.
 */

export interface ContentAnnouncement {
  /** 고유 값. 예: "course:claude-report", "guide:chatgpt/prompt-examples" */
  readonly id: string;
  readonly kind: "course" | "guide";
  readonly title: string;
  /** 카드 아래 한 줄. 예: "5개 레슨 · 약 40분 · 초급" */
  readonly meta: string;
  /** 사이트 안 경로. 예: "/courses/claude-report" */
  readonly path: `/${string}`;
  /** 알린 날(한국 날짜, YYYY-MM-DD). 공개한 날과 같게 둔다. */
  readonly announcedOn: string;
}

export const CONTENT_ANNOUNCEMENTS: readonly ContentAnnouncement[] = Object.freeze([]);

export const ANNOUNCEMENT_KIND_LABEL: Readonly<Record<ContentAnnouncement["kind"], string>> = {
  course: "코스",
  guide: "가이드",
};
