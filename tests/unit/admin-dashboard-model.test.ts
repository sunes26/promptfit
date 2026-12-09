import { describe, expect, it } from "vitest";
import {
  actionSummary,
  deltaLabel,
  ga4Line,
  koreanClock,
  koreanDateLabel,
  newsLine,
  primaryCards,
  secondaryCards,
} from "@/components/admin/dashboard/dashboard-model";
import type { DashboardStats } from "@/lib/admin/queries";

const STATS: DashboardStats = {
  reportsToday: 3,
  contactOverdue: 1,
  errorsToday: 2,
  signupsToday: 18,
  signupsYesterday: 14,
  postsToday: 27,
  commentsToday: 64,
  reportedCommentsOpen: 2,
  activeBans: 3,
  bansEnding7d: 1,
};

describe("dashboard-model", () => {
  it("한국 날짜·시각은 UTC 날짜 경계를 넘겨도 한국 기준", () => {
    // 2026-12-09T16:00:00Z = 한국 12월 10일 01:00 (목)
    const ms = Date.parse("2026-12-09T16:00:00Z");
    expect(koreanDateLabel(ms)).toBe("12월 10일 목요일");
    expect(koreanClock("2026-12-09T16:05:00Z")).toBe("01:05");
    expect(koreanClock("bad")).toBe("");
  });

  it("deltaLabel 부호", () => {
    expect(deltaLabel(18, 14)).toBe("어제보다 +4");
    expect(deltaLabel(10, 12)).toBe("어제보다 -2");
    expect(deltaLabel(5, 5)).toBe("어제와 같아요");
  });

  it("카드: 미처리 신고가 있을 때만 강조", () => {
    const open = { reports: 12, contact: 2, errorReports: 5, courseRequests: 3 };
    const cards = primaryCards(open, STATS, 2);
    expect(cards[0]).toMatchObject({ value: 12, highlight: true, sub: "오늘 +3 · 자동 숨김 2건" });
    expect(primaryCards({ ...open, reports: 0 }, STATS, 0)[0].highlight).toBe(false);
    expect(secondaryCards(STATS).map((c) => c.value)).toEqual([18, 27, 64, 3]);
  });

  it("actionSummary: 알려진 동작·모르는 동작", () => {
    expect(actionSummary({ action: "report.dismissed", targetType: "post", targetId: "88" })).toBe("글 #88 신고 기각");
    expect(actionSummary({ action: "comment.auto_hide", targetType: "comment", targetId: "5" })).toBe("댓글 #5 자동 숨김");
    expect(actionSummary({ action: "post.set_status", targetType: "post", targetId: "9" })).toBe("글 #9 상태 변경");
    expect(actionSummary({ action: "x.y", targetType: "", targetId: "" })).toBe("x.y");
  });

  it("시스템 상태 줄", () => {
    expect(ga4Line(undefined).value).toBe("미연결");
    expect(ga4Line("G-ABCD1234").value).toBe("연결됨");
    expect(ga4Line("bad").value).toBe("미연결");
    expect(newsLine("2026-12-04", "2026-12-1w", Date.parse("2026-12-09T00:00:00Z")).value).toBe("2026-12-1w · 5일 전");
    expect(newsLine(null, null, 0).value).toBe("없음");
  });
});
