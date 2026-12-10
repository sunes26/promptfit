import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIGNUP_BLOCKED_MESSAGE, authErrorMessage } from "@/lib/auth/rules";
import { mapDbError } from "@/lib/board/action-errors";
import { activeBanner, kstDate, parseBanner, parseFeatures, parseSiteSettings } from "@/lib/site-settings";

const sql = readFileSync("supabase/migrations/0025_admin_site_settings.sql", "utf8");

describe("사이트 설정", () => {
  it("설정이 없으면 모두 켜짐, false 만 끈다", () => {
    expect(parseSiteSettings([]).features.signup).toBe(true);
    expect(parseFeatures({ signup: false, board_write: "no" })).toMatchObject({
      signup: false,
      board_write: true,
    });
  });

  it("배너는 켜져 있고 기간 안일 때만", () => {
    const banner = parseBanner({
      enabled: true,
      text: "점검",
      kind: "maintenance",
      start: "2026-12-20",
      end: "2026-12-24",
    });
    expect(activeBanner(banner, "2026-12-19")).toBeNull();
    expect(activeBanner(banner, "2026-12-20")).toBe(banner);
    expect(activeBanner(banner, "2026-12-25")).toBeNull();
    expect(activeBanner({ ...banner, enabled: false }, "2026-12-21")).toBeNull();
    expect(activeBanner({ ...banner, text: "  " }, "2026-12-21")).toBeNull();
  });

  it("날짜는 한국 시간", () => {
    expect(kstDate(Date.parse("2026-12-19T15:00:00Z"))).toBe("2026-12-20");
  });

  it("DB 거절 이름은 안내 문구가 된다", () => {
    expect(mapDbError({ message: "board_banned_word" }, "post").message).toContain("사용할 수 없는 표현");
    expect(mapDbError({ message: "board_write_closed" }, "comment").message).toContain("잠시 멈췄어요");
    expect(mapDbError({ message: "consent_required" }, "post").message).toContain("가입 동의를 마치면");
  });

  it("가입 거절 원문은 그대로 보여 주지 않는다", () => {
    expect(authErrorMessage("Database error saving new user")).toBe(SIGNUP_BLOCKED_MESSAGE);
  });

  it("0025: 가입 트리거는 fail-open", () => {
    expect(sql).toMatch(/exception when others then\s+closed := false;/);
  });

  it("0025: 관리 RPC는 admin만, anon 실행 불가", () => {
    for (const fn of ["admin_set_setting", "admin_add_banned_word", "admin_remove_banned_word"]) {
      expect(sql).toMatch(new RegExp(`revoke all on function public\\.${fn}\\([^)]*\\) from public, anon;`));
    }
    expect(sql.match(/perform private\.require_admin\(\);/g)).toHaveLength(3);
    expect(sql).toContain("before insert on auth.users");
  });
});
