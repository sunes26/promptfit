import { describe, expect, it } from "vitest";
import {
  barPercent,
  parseInboxQuery,
  statusCount,
  supportsSearch,
  totalCount,
} from "@/components/admin/inbox/inbox-model";

describe("inbox-model", () => {
  it("검색어에서 필터 문법 문자를 뺀다", () => {
    expect(parseInboxQuery("  a,b(c)*d%e_f\\g  ")).toBe("a b c d e f g");
    expect(parseInboxQuery(undefined)).toBe("");
    expect(parseInboxQuery("x".repeat(300))).toHaveLength(100);
  });

  it("문의 수신함은 검색을 열지 않는다", () => {
    expect(supportsSearch("contact")).toBe(false);
    expect(supportsSearch("error_report")).toBe(true);
    expect(supportsSearch("course_request")).toBe(true);
  });

  it("막대 길이", () => {
    expect(barPercent(14, 14)).toBe(100);
    expect(barPercent(7, 14)).toBe(50);
    expect(barPercent(1, 100)).toBe(4);
    expect(barPercent(0, 10)).toBe(0);
    expect(barPercent(3, 0)).toBe(0);
  });

  it("상태별 건수", () => {
    const counts = { new: 3, done: 2 };
    expect(statusCount(counts, "new")).toBe(3);
    expect(statusCount(counts, "rejected")).toBe(0);
    expect(totalCount(counts)).toBe(5);
  });
});
