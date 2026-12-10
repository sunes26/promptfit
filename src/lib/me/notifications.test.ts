import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, NOTIFICATION_COLUMNS, consentResultLine, toPrefs, withPref } from "./notifications";

describe("알림 설정", () => {
  it("행이 비었거나 값이 없으면 모두 꺼짐으로 읽는다", () => {
    expect(toPrefs(null)).toEqual(DEFAULT_PREFS);
    expect(toPrefs({ notify_news: null })).toEqual(DEFAULT_PREFS);
  });

  it("켜 둔 항목만 켜짐으로 읽는다", () => {
    expect(toPrefs({ notify_news: true, notify_content: false, notify_comment: true })).toEqual({
      news: true,
      content: false,
      comment: true,
    });
  });

  it("한 항목만 바꾸고 원본은 그대로 둔다", () => {
    const next = withPref(DEFAULT_PREFS, "comment", true);
    expect(next).toEqual({ news: false, content: false, comment: true });
    expect(DEFAULT_PREFS.comment).toBe(false);
  });

  it("조회할 열 이름을 DB와 맞춘다", () => {
    expect(NOTIFICATION_COLUMNS).toBe("notify_news, notify_content, notify_comment");
  });
});

describe("consentResultLine", () => {
  const NOW = new Date("2026-12-10T03:00:00Z");
  it("광고성 알림은 전송자·날짜·동의/철회 결과를 보여 준다", () => {
    expect(consentResultLine("news", "뉴스 브리핑 메일", true, NOW)).toBe("프롬핏 · 2026.12.10 · 뉴스 브리핑 메일 수신 동의 처리 완료");
    expect(consentResultLine("content", "새 코스·가이드 알림", false, NOW)).toBe("프롬핏 · 2026.12.10 · 새 코스·가이드 알림 수신 철회 처리 완료");
  });
  it("댓글 알림은 광고가 아니라 켜짐/꺼짐 저장으로 알린다", () => {
    expect(consentResultLine("comment", "내 글에 댓글이 달리면", true, NOW)).toBe("내 글에 댓글이 달리면 켜짐으로 저장했어요");
  });
});
