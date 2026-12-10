import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildNavGroups } from "@/components/admin/AdminShell";
import {
  banDaysLabel,
  isBanned,
  roleLabel,
  sanctionLabel,
  shortDate,
  shortDateTime,
} from "@/components/admin/members/members-model";
import { mapRpcError } from "@/lib/admin/errors";
import { applySanctionSchema, liftBanSchema, setRoleSchema } from "@/lib/admin/schemas";

const UID = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";

describe("members-model", () => {
  it("날짜는 한국 시간", () => {
    expect(shortDate("2026-12-05T16:00:00Z")).toBe("12.06");
    expect(shortDateTime("2026-12-09T01:12:00Z")).toBe("12.09 10:12");
    expect(shortDateTime(null)).toBe("—");
  });

  it("정지 여부는 현재 시각 기준", () => {
    const now = Date.parse("2026-12-10T00:00:00Z");
    expect(isBanned("2026-12-11T00:00:00Z", now)).toBe(true);
    expect(isBanned("2026-12-09T00:00:00Z", now)).toBe(false);
    expect(isBanned(null, now)).toBe(false);
  });

  it("라벨", () => {
    expect(roleLabel("admin")).toBe("관리자");
    expect(roleLabel("moderator")).toBe("운영진");
    expect(roleLabel("member")).toBe("회원");
    expect(sanctionLabel("warn", null)).toBe("경고");
    expect(sanctionLabel("unban", null)).toBe("정지 해제");
    expect(sanctionLabel("write_ban", "2026-12-12T00:00:00Z")).toBe("글쓰기 정지 ~12.12");
  });

  it("사이드바에 회원 관리가 있다(운영진 포함)", () => {
    const counts = { reports: 0, errorReports: 0, courseRequests: 0, contact: 0 };
    const labels = buildNavGroups(counts, "moderator").flatMap((g) => g.items.map((i) => i.label));
    expect(labels).toContain("회원 관리");
  });
});

describe("제재 입력 검증", () => {
  it("경고는 기간 없이 통과", () => {
    expect(applySanctionSchema.safeParse({ userId: UID, kind: "warn", reason: "스팸 의심" }).success).toBe(true);
  });
  it("글쓰기 정지는 1·3·7·30일과 영구(0)만", () => {
    const ok = (days: number) => applySanctionSchema.safeParse({ userId: UID, kind: "write_ban", days, reason: "반복 게시" }).success;
    expect([1, 3, 7, 30].every(ok)).toBe(true);
    expect(ok(0)).toBe(true);
    expect(ok(5)).toBe(false);
    expect(applySanctionSchema.safeParse({ userId: UID, kind: "write_ban", reason: "반복 게시" }).success).toBe(false);
  });
  it("사유 2자 미만·잘못된 id·알 수 없는 종류는 거부", () => {
    expect(applySanctionSchema.safeParse({ userId: UID, kind: "warn", reason: "a" }).success).toBe(false);
    expect(applySanctionSchema.safeParse({ userId: "nope", kind: "warn", reason: "사유 있음" }).success).toBe(false);
    expect(applySanctionSchema.safeParse({ userId: UID, kind: "kick", reason: "사유 있음" }).success).toBe(false);
    expect(liftBanSchema.safeParse({ userId: UID, reason: "해제 사유" }).success).toBe(true);
    expect(liftBanSchema.safeParse({ userId: UID, reason: " " }).success).toBe(false);
  });
});

describe("오류 문구", () => {
  it("대상 보호 오류는 전용 문구", () => {
    const r = mapRpcError({ code: "P0001", message: "forbidden_target" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain("처리할 수 없어요");
  });
});

describe("0023_admin_members.sql", () => {
  const sql = readFileSync("supabase/migrations/0023_admin_members.sql", "utf8");
  it("모든 함수는 search_path를 비우고 anon 실행을 막는다", () => {
    for (const fn of ["admin_list_members", "admin_member_counts", "admin_member_detail", "admin_apply_sanction", "admin_lift_ban"]) {
      expect(sql).toMatch(new RegExp(`revoke all on function public\\.${fn}\\([^)]*\\) from public, anon`));
    }
    expect(sql).not.toMatch(/auth\.users[\s\S]{0,40}email/);
  });
  it("글쓰기 정지를 글·댓글 작성에 강제한다", () => {
    expect(sql).toContain("board_write_banned");
    expect(sql).toContain("before insert on public.board_posts");
    expect(sql).toContain("before insert on public.board_comments");
  });
});

describe("영구 정지·권한 변경", () => {
  it("infinity는 정지 중이며 영구로 표시", () => {
    expect(isBanned("infinity", Date.now())).toBe(true);
    expect(sanctionLabel("write_ban", "infinity")).toBe("글쓰기 영구 정지");
    expect(sanctionLabel("role_change", null)).toBe("권한 변경");
    expect(banDaysLabel(0)).toBe("영구");
  });

  it("권한 값 검증", () => {
    expect(setRoleSchema.safeParse({ userId: UID, role: "moderator", reason: "승격 사유" }).success).toBe(true);
    expect(setRoleSchema.safeParse({ userId: UID, role: "owner", reason: "승격 사유" }).success).toBe(false);
    expect(setRoleSchema.safeParse({ userId: UID, role: "admin", reason: "a" }).success).toBe(false);
  });

  it("마지막 관리자 오류 문구", () => {
    const r = mapRpcError({ code: "P0001", message: "last_admin" });
    if (!r.ok) expect(r.message).toContain("마지막 관리자");
  });
});

describe("0024_admin_members_hardening.sql", () => {
  const sql = readFileSync("supabase/migrations/0024_admin_members_hardening.sql", "utf8");

  it("설정값이 없을 때 role이 바뀌지 않도록 coalesce로 비교한다", () => {
    expect(sql).toContain("coalesce(current_setting('private.allow_role_change', true), '') = 'on'");
  });

  it("권한 변경은 관리자만, 이메일은 관리자에게만", () => {
    expect(sql).toContain("if not (select private.is_admin()) then");
    expect(sql).toContain("case when v_admin then b.mail else null end");
    expect(sql).toContain("revoke all on function public.admin_set_role(uuid, text, text) from public, anon");
  });
});
