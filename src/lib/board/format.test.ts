import { describe, expect, it } from "vitest";
import {
  formatBoardCommentTime,
  formatBoardDate,
  formatBoardDateTime,
  formatBoardRelative,
  formatCount,
  getCategoryLabel,
} from "./format";

const NOW = "2026-12-09T12:00";

describe("formatBoardDate", () => {
  it("오늘 글은 HH:mm으로 표기한다", () => {
    expect(formatBoardDate("2026-12-09T09:41", NOW)).toBe("09:41");
    expect(formatBoardDate("2026-12-09T00:05", NOW)).toBe("00:05");
  });
  it("지난 글은 MM.DD로 표기한다", () => {
    expect(formatBoardDate("2026-12-08T23:59", NOW)).toBe("12.08");
    expect(formatBoardDate("2026-11-20T10:00", NOW)).toBe("11.20");
  });
  it("기준 시각이 바뀌면 같은 글도 다르게 표기한다", () => {
    expect(formatBoardDate("2026-12-09T09:41", "2026-12-10T08:00")).toBe("12.09");
  });
  it("기준 시각보다 미래인 글은 날짜로 표기한다", () => {
    expect(formatBoardDate("2026-12-20T09:00", NOW)).toBe("12.20");
    expect(formatBoardDate("2026-12-09T18:00", NOW)).toBe("12.09");
  });
  it("now를 생략해도 오류 없이 표기한다", () => {
    expect(formatBoardDate("2000-01-02T03:04")).toBe("01.02");
  });
});

describe("formatBoardDateTime", () => {
  it("YYYY.MM.DD HH:mm 형식이다", () => {
    expect(formatBoardDateTime("2026-12-09T09:41")).toBe("2026.12.09 09:41");
  });
});

describe("formatBoardCommentTime", () => {
  it("댓글 시각은 항상 MM.DD HH:mm이다", () => {
    expect(formatBoardCommentTime("2026-12-09T09:58")).toBe("12.09 09:58");
    expect(formatBoardCommentTime("2026-12-08T21:03")).toBe("12.08 21:03");
  });
});

describe("formatBoardRelative", () => {
  it("1시간 미만은 분, 하루 미만은 반올림한 시간으로 표기한다", () => {
    expect(formatBoardRelative("2026-12-09T11:30", NOW)).toBe("30분 전");
    expect(formatBoardRelative("2026-12-09T10:12", NOW)).toBe("2시간 전");
    expect(formatBoardRelative("2026-12-09T07:20", NOW)).toBe("5시간 전");
  });
  it("하루 이상 지난 글은 날짜로 표기한다", () => {
    expect(formatBoardRelative("2026-12-08T08:20", NOW)).toBe("12.08");
  });
  it("미래 글은 '방금 전'이나 음수 시간 대신 날짜로 표기한다", () => {
    expect(formatBoardRelative("2026-12-09T12:30", NOW)).toBe("12.09");
    expect(formatBoardRelative("2026-12-20T09:00", NOW)).toBe("12.20");
  });
});

describe("formatCount", () => {
  it("천 단위 쉼표를 넣는다", () => {
    expect(formatCount(1204)).toBe("1,204");
    expect(formatCount(312)).toBe("312");
    expect(formatCount(0)).toBe("0");
  });
});

describe("getCategoryLabel", () => {
  it("분류 한글 이름을 돌려준다", () => {
    expect(getCategoryLabel("notice")).toBe("공지");
    expect(getCategoryLabel("question")).toBe("질문");
    expect(getCategoryLabel("tips")).toBe("쓰는 법·팁");
  });
});
