import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// 요청서의 '0006' 마이그레이션. 0006 번호가 이미 쓰여 파일은 0010_board_soft_delete.sql이다.
const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0010_board_soft_delete.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

const ERROR_CODES = [
  "board_login_required",
  "board_email_unconfirmed",
  "board_not_found",
  "board_not_owner",
  "board_already_deleted",
] as const;

describe("0010 board soft delete (static)", () => {
  it("defines both RPCs in public and private", () => {
    for (const fn of ["public.delete_own_post(p_post_id bigint)", "public.delete_own_comment(p_comment_id bigint)"]) {
      expect(CODE).toContain(`function ${fn}`);
    }
    expect(CODE).toContain("function private.delete_own_post(p_post_id bigint)");
    expect(CODE).toContain("function private.delete_own_comment(p_comment_id bigint)");
  });

  it("security definer lives only in the private schema and pins search_path", () => {
    const definers = CODE.match(/create or replace function ([\w.]+)\([^)]*\)[\s\S]*?security definer/g) ?? [];
    expect(definers.length).toBe(2);
    for (const d of definers) expect(d).toContain("function private.");
    expect(CODE.match(/set search_path = ''/g)?.length).toBe(4);
    expect(CODE.match(/security invoker/g)?.length).toBe(2);
  });

  it("revokes from public and anon, and grants execute to authenticated only", () => {
    for (const sig of ["private.delete_own_post(bigint)", "private.delete_own_comment(bigint)", "public.delete_own_post(bigint)", "public.delete_own_comment(bigint)"]) {
      expect(CODE).toContain(`revoke all on function ${sig} from public, anon;`);
      expect(CODE).toContain(`grant execute on function ${sig} to authenticated;`);
    }
    expect(CODE).not.toMatch(/to anon/);
  });

  it("checks login and email confirmation using auth.uid() and the existing helper", () => {
    expect(CODE).toContain("(select auth.uid())");
    expect(CODE).toContain("(select private.is_email_confirmed())");
  });

  it("raises each fixed error code", () => {
    for (const name of ERROR_CODES) expect(CODE).toContain(`raise exception '${name}'`);
  });

  it("soft-deletes by updating status and never hard deletes", () => {
    expect(CODE).toContain("update public.board_posts set status = 'deleted'");
    expect(CODE).toContain("update public.board_comments set status = 'deleted'");
    expect(CODE).not.toMatch(/delete from|drop |truncate/i);
  });

  it("treats hidden targets as not found and locks the row", () => {
    expect(CODE).toContain("v_status <> 'visible'");
    expect(CODE.match(/for update;/g)?.length).toBe(2);
  });
});
