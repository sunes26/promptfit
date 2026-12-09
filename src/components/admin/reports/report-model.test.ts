import { describe, expect, it } from "vitest";
import { REPORT_VIEWS, boardHref, parseReportQuery, parseTarget, reasonLabel, rowReason, rowStatus, targetSub, targetSummary } from "./report-model";

describe("report-model", () => {
  it("parseTarget accepts valid refs only", () => {
    expect(parseTarget("post:123")).toEqual({ type: "post", id: 123 });
    expect(parseTarget("comment:45")).toEqual({ type: "comment", id: 45 });
    for (const bad of [undefined, "", "post:0", "post:-1", "user:1", "post:1;x", "post:abc"]) {
      expect(parseTarget(bad)).toBeNull();
    }
  });

  it("privacy beats top reason", () => {
    expect(rowReason({ privacyCount: 1, topReason: "spam" })).toBe("privacy");
    expect(rowReason({ privacyCount: 0, topReason: "spam" })).toBe("spam");
  });

  it("reasonLabel falls back to other", () => {
    expect(reasonLabel("abuse")).toBe("욕설·비방");
    expect(reasonLabel("zzz")).toBe("기타");
  });

  it("rowStatus", () => {
    expect(rowStatus({ autoHidden: true, hasOpen: true })).toBe("autoHidden");
    expect(rowStatus({ autoHidden: false, hasOpen: true })).toBe("pending");
    expect(rowStatus({ autoHidden: false, hasOpen: false })).toBe("done");
  });

  it("summary and sub text", () => {
    expect(targetSummary({ targetTitle: " 제목 ", targetExcerpt: "본문" })).toBe("제목");
    expect(targetSummary({ targetTitle: null, targetExcerpt: "본문" })).toBe("본문");
    expect(targetSummary({ targetTitle: null, targetExcerpt: " " })).toBe("(내용 없음)");
    expect(targetSub({ targetType: "post", targetId: 7, authorNickname: "하루" })).toBe("글 #7 · 하루");
    expect(targetSub({ targetType: "comment", targetId: 8, authorNickname: null })).toBe("댓글 #8 · 알 수 없음");
  });

  it("boardHref", () => {
    expect(boardHref(5)).toBe("/board/5");
    expect(boardHref(null)).toBeNull();
  });

  it("탭은 4가지, 검색어는 잘라서 쓴다", () => {
    expect(REPORT_VIEWS).toEqual(["open", "auto", "resolved", "dismissed"]);
    expect(parseReportQuery("  광고  ")).toBe("광고");
    expect(parseReportQuery(undefined)).toBe("");
    expect(parseReportQuery("x".repeat(300))).toHaveLength(100);
  });
});
