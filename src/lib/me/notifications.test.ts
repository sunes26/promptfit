import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, NOTIFICATION_COLUMNS, toPrefs, withPref } from "./notifications";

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
