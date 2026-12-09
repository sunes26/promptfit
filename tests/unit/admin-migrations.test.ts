// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (name: string) => readFileSync(join(process.cwd(), "supabase/migrations", name), "utf8");
const core = read("0012_admin_core.sql");
const inboxes = read("0013_inboxes.sql");
const moderation = read("0014_admin_moderation.sql");

/** `create function <name>(...) ... as $$ ... $$;` 블록을 이름별로 나눈다. */
function functionBlocks(sql: string, schema: string): Map<string, string> {
  const blocks = new Map<string, string>();
  const re = new RegExp(`create function ${schema}\\.(\\w+)\\(([\\s\\S]*?)\\n\\$\\$;`, "g");
  for (const m of sql.matchAll(re)) blocks.set(m[1], m[0]);
  return blocks;
}

describe("0014 운영자 RPC 보안 규칙", () => {
  const rpcs = functionBlocks(moderation, "public");

  it("admin_* 함수를 모두 찾는다", () => {
    expect([...rpcs.keys()].sort()).toEqual(
      [
        "admin_list_comments",
        "admin_list_posts",
        "admin_list_report_targets",
        "admin_report_detail",
        "admin_resolve_report",
        "admin_set_comment_status",
        "admin_set_inbox_status",
        "admin_set_post_pinned",
        "admin_set_post_status",
        "admin_sidebar_counts",
        "admin_whoami",
      ].sort(),
    );
  });

  it("모든 함수가 security definer + search_path 비움", () => {
    for (const [name, body] of rpcs) {
      expect(body, name).toMatch(/security definer/);
      expect(body, name).toMatch(/set search_path = ''/);
    }
  });

  it("whoami를 뺀 모든 함수는 첫 줄에서 운영자를 확인한다", () => {
    for (const [name, body] of rpcs) {
      if (name === "admin_whoami") continue;
      expect(body, name).toMatch(/perform private\.require_staff\(\);/);
    }
  });

  it("모든 함수에서 anon 실행 권한을 회수하고 authenticated에만 준다", () => {
    for (const name of rpcs.keys()) {
      expect(moderation, name).toMatch(
        new RegExp(`revoke all on function public\\.${name}\\([^)]*\\) from public, anon;`),
      );
      expect(moderation, name).toMatch(
        new RegExp(`grant execute on function public\\.${name}\\([^)]*\\) to authenticated;`),
      );
      expect(moderation, name).not.toMatch(
        new RegExp(`grant execute on function public\\.${name}\\([^)]*\\) to[^;]*anon`),
      );
    }
  });

  it("상태를 바꾸는 함수는 같은 트랜잭션에서 감사 로그를 남긴다", () => {
    for (const name of [
      "admin_set_post_status",
      "admin_set_comment_status",
      "admin_set_post_pinned",
      "admin_resolve_report",
      "admin_set_inbox_status",
    ]) {
      expect(rpcs.get(name), name).toMatch(/perform private\.write_audit\(/);
    }
  });

  it("사유가 필요한 처분은 clean_reason으로 검증한다", () => {
    for (const name of [
      "admin_set_post_status",
      "admin_set_comment_status",
      "admin_set_post_pinned",
      "admin_resolve_report",
    ]) {
      expect(rpcs.get(name), name).toMatch(/private\.clean_reason\(/);
    }
  });

  it("신고 목록·상세는 신고자(reporter_id)를 돌려주지 않는다", () => {
    for (const name of ["admin_list_report_targets", "admin_report_detail"]) {
      const body = rpcs.get(name) ?? "";
      const returnsOrBuilds = body.replace(/count\(distinct r\.reporter_id\)/g, "");
      expect(returnsOrBuilds, name).not.toMatch(/reporter_id/);
    }
  });

  it("내부 함수 private.*는 사용자에게 실행 권한을 주지 않는다(require_staff·is_* 제외)", () => {
    for (const name of ["clean_reason", "auto_hide_on_report", "write_audit_system"]) {
      expect(moderation).toMatch(
        new RegExp(`revoke all on function private\\.${name}\\([^)]*\\) from public, anon, authenticated;`),
      );
    }
  });

  it("자동 숨김은 운영자 복구 이후의 신고만 세고 가입 24시간 미만 신고자를 뺀다", () => {
    const trigger = functionBlocks(moderation, "private").get("auto_hide_on_report") ?? "";
    expect(trigger).toMatch(/last_restore/);
    expect(trigger).toMatch(/interval '24 hours'/);
    expect(trigger).toMatch(/qualified < 3/);
    expect(moderation).toMatch(
      /create trigger board_reports_auto_hide[\s\S]*after insert on public\.board_reports/,
    );
  });
});

describe("0014 신고 테이블 잠금", () => {
  it("운영자의 board_reports 직접 조회·수정 경로를 닫는다", () => {
    expect(moderation).toMatch(/drop policy "reports_select_own_or_staff"/);
    expect(moderation).toMatch(/drop policy "reports_update_staff"/);
    expect(moderation).toMatch(/revoke update on public.board_reports from authenticated;/);
    expect(moderation).toContain('create policy "reports_select_own" on public.board_reports');
    expect(moderation).toContain("using (reporter_id = (select auth.uid()));");
  });

  it("자동 숨김은 기각된 신고와 작성자 본인 신고를 세지 않는다", () => {
    const trigger = functionBlocks(moderation, "private").get("auto_hide_on_report") ?? "";
    expect(trigger).toMatch(/r.status <> 'dismissed'/);
    expect(trigger).toMatch(/r.reporter_id is distinct from/);
  });

  it("수신함 상태 변경은 비운 메모로 기존 메모를 지우지 않는다", () => {
    expect(moderation).not.toMatch(/admin_note = note,/);
  });
});

describe("0012·0013 테이블 보안 규칙", () => {
  const tables = (sql: string) => [...sql.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);

  it("새 테이블은 모두 RLS를 켜고 anon·authenticated 권한을 먼저 걷는다", () => {
    for (const [sql, label] of [
      [core, "0012"],
      [inboxes, "0013"],
    ] as const) {
      const names = tables(sql);
      expect(names.length, label).toBeGreaterThan(0);
      for (const t of names) {
        expect(sql, `${label} ${t}`).toMatch(
          new RegExp(`alter table public\\.${t} enable row level security;`),
        );
        expect(sql, `${label} ${t}`).toMatch(
          new RegExp(`revoke all on table public\\.${t} from anon, authenticated;`),
        );
      }
    }
  });

  it("감사 로그·수신함은 anon에게 아무 권한도 주지 않고 update/delete 권한도 없다", () => {
    for (const t of [
      "admin_audit_logs",
      "user_sanctions",
      "banned_words",
      "error_reports",
      "course_requests",
      "contact_messages",
    ]) {
      const grants = [
        ...(core + inboxes).matchAll(
          new RegExp(`grant ([^;]*) on (?:table )?public\\.${t} to ([^;]*);`, "g"),
        ),
      ];
      for (const g of grants) {
        expect(g[2], t).not.toMatch(/anon/);
        expect(g[1], t).not.toMatch(/update|delete|insert/);
      }
    }
  });

  it("site_settings만 anon 읽기를 허용한다(공개 값 전용)", () => {
    expect(core).toMatch(/grant select on public\.site_settings to anon, authenticated;/);
    expect(core).not.toMatch(/grant (?:insert|update|delete)[^;]*on public\.site_settings/);
  });

  it("감사 로그 행위자는 비워 둘 수 있다(시스템 처분)", () => {
    expect(core).toMatch(/actor_id uuid references public\.profiles \(id\),/);
  });
});
