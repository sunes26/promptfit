import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0029_staff_badge.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0029 staff badge (static)", () => {
  it("derives is_staff from role and withdrawal as a read-only generated column", () => {
    expect(CODE).toMatch(
      /add column is_staff boolean\s+generated always as \(role in \('moderator', 'admin'\) and deleted_at is null\) stored;/,
    );
  });

  it("exposes only is_staff, never role or the settings columns revoked in 0027", () => {
    expect(CODE).toContain("grant select (is_staff) on public.profiles to anon, authenticated;");
    const grants = CODE.match(/grant [^;]+;/g) ?? [];
    expect(grants).toHaveLength(1);
    expect(CODE).not.toMatch(/\brole\b[^;]*to (anon|authenticated)/);
    expect(CODE).not.toMatch(/notify_|nickname_changed_at|grant update|grant insert/);
  });
});
