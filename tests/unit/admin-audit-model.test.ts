import { describe, expect, it } from "vitest";
import { buildNavGroups } from "@/components/admin/AdminShell";
import {
  auditActionLabel,
  auditActionTone,
  auditTargetLabel,
  auditTime,
  categoryPrefixes,
  csvCell,
  csvRow,
  parseAuditCategory,
} from "@/components/admin/audit/audit-model";
import { breadcrumbLabel } from "@/components/admin/AdminTopBar";

describe("audit-model", () => {
  it("시각은 한국 시간 MM.DD HH:mm", () => {
    expect(auditTime("2026-12-09T03:31:00Z")).toBe("12.09 12:31");
    expect(auditTime("2026-12-09T16:05:00Z")).toBe("12.10 01:05");
    expect(auditTime("bad")).toBe("");
  });

  it("동작 이름: 상태 변경은 결과 상태로, 모르는 동작은 그대로", () => {
    const base = { targetType: "post", after: null };
    expect(auditActionLabel({ ...base, action: "post.set_status", after: { status: "hidden" } })).toBe("글 숨김");
    expect(auditActionLabel({ ...base, action: "post.set_status", after: { status: "visible" } })).toBe("글 복구");
    expect(auditActionLabel({ targetType: "comment", action: "comment.set_status", after: { status: "deleted" } })).toBe(
      "댓글 삭제",
    );
    expect(auditActionLabel({ ...base, action: "post.set_status" })).toBe("글 상태 변경");
    expect(auditActionLabel({ ...base, action: "report.dismissed" })).toBe("신고 기각");
    expect(auditActionLabel({ ...base, action: "post.auto_hide" })).toBe("자동 숨김");
    expect(auditActionLabel({ ...base, action: "x.unknown" })).toBe("x.unknown");
  });

  it("대상 이름과 색", () => {
    expect(auditTargetLabel("post", "471")).toBe("글 #471");
    expect(auditTargetLabel("comment", "9")).toBe("댓글 #9");
    expect(auditTargetLabel("system", "retention")).toBe("시스템");
    expect(auditActionTone("post.auto_hide")).toBe("danger");
    expect(auditActionTone("report.resolved")).toBe("accent");
    expect(auditActionTone("settings.update")).toBe("neutral");
  });

  it("분류는 허용 값만, 나머지는 전체", () => {
    expect(parseAuditCategory("report")).toBe("report");
    expect(parseAuditCategory("zzz")).toBe("all");
    expect(parseAuditCategory(undefined)).toBe("all");
    expect(categoryPrefixes("all")).toEqual([]);
    expect(categoryPrefixes("board")).toEqual(["post.", "comment."]);
  });

  it("CSV: 따옴표 이스케이프와 수식 방어", () => {
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvCell("+1")).toBe(`"'+1"`);
    expect(csvCell("-1")).toBe(`"'-1"`);
    expect(csvCell("@sum")).toBe(`"'@sum"`);
    expect(csvCell("평범한 글")).toBe('"평범한 글"');
    expect(csvRow(["a", "b,c"])).toBe('"a","b,c"');
  });

  it("사이드바 감사 로그는 관리자에게만 보인다", () => {
    const labels = (role: "admin" | "moderator") =>
      buildNavGroups({ reports: 0, errorReports: 0, courseRequests: 0, contact: 0 }, role).flatMap((g) =>
        g.items.map((i) => i.label),
      );
    expect(labels("admin")).toContain("감사 로그");
    expect(labels("moderator")).not.toContain("감사 로그");
    expect(breadcrumbLabel("/admin/audit-log")).toBe("감사 로그");
  });
});
