// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ADMIN_MESSAGES, mapRpcError } from "@/lib/admin/errors";

describe("작성자 삭제 복구 차단", () => {
  it("author_deleted 오류는 고정 문구로 바뀐다", () => {
    expect(mapRpcError({ code: "P0001", message: "author_deleted" })).toEqual({
      ok: false,
      message: ADMIN_MESSAGES.authorDeleted,
    });
  });

  it("다른 P0001 오류는 일반 실패 문구를 쓴다", () => {
    expect(mapRpcError({ code: "P0001", message: "boom" })).toEqual({ ok: false, message: ADMIN_MESSAGES.failed });
  });
});

describe("0015_admin_restore_guard.sql", () => {
  const sql = readFileSync("supabase/migrations/0015_admin_restore_guard.sql", "utf8");

  it("판정 함수는 search_path를 비우고 일반 사용자에게 열지 않는다", () => {
    expect(sql).toContain("create function private.is_author_deleted(");
    expect(sql).toContain("revoke all on function private.is_author_deleted(text, bigint) from public, anon, authenticated;");
    expect(sql.slice(sql.indexOf("is_author_deleted("), sql.indexOf("revoke all on function private.is_author_deleted"))).toContain("set search_path = ''");
  });

  it("두 상태 변경 RPC가 작성자 삭제 건의 변경을 막는다", () => {
    expect(sql.match(/raise exception 'author_deleted'/g)).toHaveLength(2);
  });

  it("반환 열이 바뀌는 목록 함수는 지우고 다시 만들며 권한을 다시 준다", () => {
    for (const name of ["admin_list_report_targets", "admin_list_posts", "admin_list_comments"]) {
      expect(sql).toContain(`drop function public.${name}(`);
      expect(sql).toContain(`grant execute on function public.${name}(`);
      expect(sql).toContain(`revoke all on function public.${name}(`);
    }
  });
});
