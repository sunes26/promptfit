import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// 요청서의 '0007' 마이그레이션. 0007 번호가 이미 쓰여 파일은 0011_board_engagement_guards.sql이다.
const SQL = readFileSync(
  resolve(process.cwd(), "supabase/migrations/0011_board_engagement_guards.sql"),
  "utf8",
);
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0011 board engagement guards (static)", () => {
  it("rate limit trigger pins search_path, revokes execute and uses a non-deletable event log", () => {
    expect(CODE).toMatch(
      /function private\.guard_engagement_insert\(\)[\s\S]*security definer[\s\S]*set search_path = ''/,
    );
    expect(CODE).toContain(
      "revoke all on function private.guard_engagement_insert() from public, anon, authenticated;",
    );
    expect(CODE).toContain("c_per_minute constant integer := 30");
    expect(CODE).toContain("raise exception 'board_rate_limit_engagement'");
    expect(CODE).toContain("('moderator', 'admin')");
  });

  it("attaches the guard to likes, comment likes and scraps", () => {
    for (const t of ["board_post_likes", "board_comment_likes", "board_scraps"]) {
      expect(CODE).toMatch(
        new RegExp(String.raw`create trigger ${t}_guard_insert\s+before insert on public\.${t}`),
      );
    }
  });

  it("event log has RLS enabled, no policies, no API grants", () => {
    expect(CODE).toContain("alter table private.engagement_events enable row level security");
    expect(CODE).not.toMatch(/create policy/);
    expect(CODE).toContain("revoke all on table private.engagement_events from public, anon, authenticated");
  });

  it("update policies require a confirmed email on both using and with check", () => {
    for (const p of ["board_posts_update_own", "board_comments_update_own"]) {
      const block = CODE.slice(CODE.indexOf(`alter policy "${p}"`)).split(";")[0];
      expect(block.match(/private\.is_email_confirmed\(\)/g)?.length).toBe(2);
    }
  });

  it("is additive and idempotent", () => {
    expect(CODE).not.toMatch(/drop table|drop column|truncate|drop policy/i);
    expect(CODE).toContain("create table if not exists private.engagement_events");
    expect(CODE).toContain("drop trigger if exists");
  });
});
