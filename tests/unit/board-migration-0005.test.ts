import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { mapDbError } from "@/lib/board/action-errors";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0005_board_guards_hardening.sql"), "utf8");
const UNSAFE_SQL = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0005 board guards hardening (static)", () => {
  it("shares one link-count function between insert and update guards", () => {
    expect(SQL).toMatch(/create or replace function private\.post_link_count\(/);
    const uses = UNSAFE_SQL.match(/private\.post_link_count\(new\.body, new\.prompt_block\)/g) ?? [];
    expect(uses.length).toBe(2);
  });

  it("adds an UPDATE trigger limited to title/body/prompt_block", () => {
    expect(SQL).toMatch(
      /create trigger board_posts_guard_update\s+before update of title, body, prompt_block on public\.board_posts/,
    );
  });

  it("update guard raises the same error code the app maps and exempts staff", () => {
    const fn = SQL.slice(SQL.indexOf("function private.guard_post_update"));
    expect(fn).toContain("board_too_many_links");
    expect(fn).toContain("('moderator', 'admin')");
    expect(fn).toContain("is distinct from old.body");
  });

  it("does not apply duplicate-body or rate-limit checks on UPDATE", () => {
    const fn = SQL.slice(SQL.indexOf("function private.guard_post_update"), SQL.indexOf("drop trigger"));
    expect(fn).not.toContain("board_duplicate_post");
    expect(fn).not.toContain("board_rate_limit_post");
  });

  it("security definer functions pin search_path and revoke execute", () => {
    expect(SQL.match(/set search_path = ''/g)?.length).toBeGreaterThanOrEqual(4);
    expect(SQL).toMatch(/revoke all on function private\.guard_post_update\(\) from public, anon, authenticated/);
    expect(SQL).toMatch(/revoke all on function private\.post_link_count\(text, text\) from public, anon, authenticated/);
  });

  it("view counter has per-minute and per-hour caps and stops incrementing past the cap", () => {
    expect(SQL).toMatch(/c_per_minute constant integer := 20/);
    expect(SQL).toMatch(/c_per_hour constant integer := 60/);
    expect(SQL).toMatch(/where b\.hits < c_per_minute/);
    expect(SQL).toMatch(/v_hour_total >= c_per_hour/);
  });

  it("enables RLS on the view bucket table without adding policies", () => {
    expect(SQL).toMatch(/alter table private\.post_view_buckets enable row level security/);
    expect(UNSAFE_SQL).not.toMatch(/create policy/);
  });

  it("is additive and idempotent: no destructive statements", () => {
    expect(UNSAFE_SQL).not.toMatch(/drop table|drop column|truncate|delete from public|alter table .* disable/i);
  });

  it("DB error names raised by the guards map to Korean messages in the app", () => {
    const post = mapDbError({ code: "P0001", message: "board_rate_limit_post" }, "post");
    expect(post.message).toContain("5분에 3개");
    const links = mapDbError({ code: "P0001", message: "board_too_many_links" }, "post");
    expect(links.message).toContain("링크는 글 하나에 3개");
    for (const name of ["board_rate_limit_post", "board_too_many_links"]) {
      expect(SQL).toContain(name);
    }
  });
});
