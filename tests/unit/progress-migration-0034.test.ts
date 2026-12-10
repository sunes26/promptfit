import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0034_learning_progress.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0034 learning_progress (static)", () => {
  it("회원 한 명 한 행, 탈퇴(auth.users 삭제)하면 함께 지워진다", () => {
    expect(CODE).toMatch(/user_id uuid primary key references auth\.users \(id\) on delete cascade/);
  });

  it("객체 JSON만, 256KiB 상한", () => {
    expect(CODE).toContain("jsonb_typeof(data) = 'object'");
    expect(CODE).toContain("octet_length(data::text) <= 262144");
  });

  it("RLS를 켜고 본인 행만 읽기·넣기·바꾸기, 지우기 정책은 없다", () => {
    expect(CODE).toContain("alter table public.learning_progress enable row level security;");
    const policies = CODE.match(/create policy[^;]+;/g) ?? [];
    expect(policies).toHaveLength(3);
    for (const policy of policies) {
      expect(policy).toMatch(/to authenticated/);
      expect(policy).toContain("(select auth.uid()) = user_id");
    }
    expect(policies.some((p) => /for delete/.test(p))).toBe(false);
    expect(policies.find((p) => /for update/.test(p))).toMatch(/using \([^]*\)\s+with check \([^]*\)/);
  });

  it("anon에는 아무 권한도 없고, 회원은 data만 바꾼다(revision·updated_at은 트리거)", () => {
    expect(CODE).toContain("revoke all on table public.learning_progress from public, anon, authenticated;");
    const grants = (CODE.match(/grant [^;]+;/g) ?? []).filter((g) => /authenticated|anon/.test(g));
    expect(grants).toEqual([
      "grant select on table public.learning_progress to authenticated;",
      "grant insert (user_id, data) on table public.learning_progress to authenticated;",
      "grant update (data) on table public.learning_progress to authenticated;",
    ]);
    expect(CODE).toMatch(/new\.revision := old\.revision \+ 1;/);
    expect(CODE).toMatch(/new\.user_id := old\.user_id;/);
    expect(CODE).toMatch(/set search_path = ''/);
  });
});
