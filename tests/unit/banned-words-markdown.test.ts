import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/migrations/0026_banned_words_markdown.sql", "utf8");

describe("0026 금칙어 서식 우회 방지", () => {
  it("원문 비교는 남기고 서식 뺀 사본을 더 비교한다", () => {
    expect(sql).toContain("strpos(c.plain,");
    expect(sql).toContain("strpos(c.bare,");
  });

  it("새 함수는 아무도 직접 실행할 수 없다", () => {
    expect(sql).toContain("revoke all on function private.strip_format(text) from public, anon, authenticated;");
  });
});
