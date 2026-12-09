import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0016_board_post_edited_at.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0016 board post edited_at (static)", () => {
  it("adds a nullable edited_at column idempotently", () => {
    expect(CODE).toContain("add column if not exists edited_at timestamptz;");
    expect(CODE).not.toMatch(/edited_at timestamptz not null/);
  });

  it("marks edits only when title/body/prompt_block changed and the author made the change", () => {
    expect(CODE).toContain("new.title is distinct from old.title");
    expect(CODE).toContain("new.body is distinct from old.body");
    expect(CODE).toContain("new.prompt_block is distinct from old.prompt_block");
    expect(CODE).toContain("old.author_id = (select auth.uid())");
    expect(CODE).toContain("new.edited_at := now()");
  });

  it("fires only on content columns, so status/counter updates never touch it", () => {
    expect(CODE).toMatch(/before update of title, body, prompt_block on public\.board_posts/);
    expect(CODE).not.toMatch(/update of[^;]*status/);
  });

  it("pins search_path, revokes execute, and does not widen column grants", () => {
    expect(CODE).toContain("set search_path = ''");
    expect(CODE).toContain("revoke all on function private.mark_post_edited() from public, anon, authenticated;");
    expect(CODE).not.toMatch(/grant update/i);
  });

  it("only adds things (no drops of data, no delete)", () => {
    expect(CODE).not.toMatch(/drop (table|column)|delete from|truncate/i);
  });
});
