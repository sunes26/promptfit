// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ADMIN_MESSAGES, mapRpcError } from "@/lib/admin/errors";

describe("보관 기간이 지난 글 복구 차단", () => {
  it("content_purged 오류는 고정 문구로 바뀐다", () => {
    expect(mapRpcError({ code: "P0001", message: "content_purged" })).toEqual({
      ok: false,
      message: ADMIN_MESSAGES.contentPurged,
    });
  });
});

describe("0020_retention_purge.sql", () => {
  const sql = readFileSync("supabase/migrations/0020_retention_purge.sql", "utf8");

  it("정리 함수는 일반 사용자가 부를 수 없다", () => {
    expect(sql).toContain(
      "revoke all on function private.run_retention_purge() from public, anon, authenticated;",
    );
  });

  it("보관 기간 값이 정책대로다", () => {
    expect(sql).toMatch(/deleted_at < now\(\) - interval '30 days'/);
    expect(sql).toMatch(/handled_at < now\(\) - interval '90 days'/);
    expect(sql.match(/interval '1 year'/g)).toHaveLength(5);
  });

  it("권한 변경 기록과 새 오류 제보·강의 요청은 지우지 않는다", () => {
    expect(sql).toContain("kind <> 'role_change'");
    expect(sql).toMatch(/delete from public\.error_reports\s+where status <> 'new'/);
    expect(sql).toMatch(/delete from public\.course_requests\s+where status <> 'new'/);
  });

  it("처리 중인 열린 신고는 지우지 않는다", () => {
    expect(sql).toMatch(/delete from public\.board_reports\s+where status <> 'open'/);
  });

  it("매일 한 번 일정이 등록된다", () => {
    expect(sql).toContain("cron.schedule('promptfit-retention-purge', '0 18 * * *'");
  });
});

describe("0022_retention_policy_align.sql", () => {
  const sql = readFileSync("supabase/migrations/0022_retention_policy_align.sql", "utf8");

  it("처리 여부와 관계없이 접수일 기준으로 지운다", () => {
    expect(sql).toMatch(/delete from public\.board_reports\s+where created_at < now\(\) - interval '1 year'/);
    expect(sql).toMatch(/delete from public\.error_reports\s+where created_at < now\(\) - interval '1 year'/);
    expect(sql).toMatch(
      /delete from public\.course_requests\s+where created_at < now\(\) - interval '1 year'/,
    );
    expect(sql).toMatch(
      /update public\.contact_messages[\s\S]*where created_at < now\(\) - interval '90 days'/,
    );
  });

  it("권한 변경 기록은 계속 보존한다", () => {
    expect(sql).toContain("kind <> 'role_change'");
  });
});

describe("0021_retention_schedule_kst4.sql", () => {
  it("한국 시간 새벽 4시(19:00 UTC)", () => {
    const sql = readFileSync("supabase/migrations/0021_retention_schedule_kst4.sql", "utf8");
    expect(sql).toContain("'0 19 * * *'");
  });
});
