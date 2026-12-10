import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0035_newsletter_optin.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0035 newsletter opt-in (static)", () => {
  it("moves marketing consent into notify_news/notify_content before dropping the old columns", () => {
    const move = CODE.indexOf("where marketing_opt_in");
    const drop = CODE.indexOf("drop column marketing_opt_in");
    expect(move).toBeGreaterThan(-1);
    expect(drop).toBeGreaterThan(move);
    expect(CODE).toMatch(/set notify_news = true,[\s\S]*notify_content = true/);
    // 원래 동의 시각을 지키려고 트리거를 잠시 끄고 다시 켠다.
    expect(CODE.indexOf("disable trigger profiles_stamp_notify_agreed_at")).toBeLessThan(move);
    expect(CODE.indexOf("enable trigger profiles_stamp_notify_agreed_at")).toBeGreaterThan(move);
    expect(CODE).toContain("coalesce(marketing_agreed_at, now())");
  });

  it("no function body still writes the dropped columns", () => {
    const dropAt = "drop column marketing_agreed_at;";
    const afterDrop = CODE.slice(CODE.indexOf(dropAt) + dropAt.length);
    expect(afterDrop).not.toMatch(/marketing_opt_in|marketing_agreed_at/);
    const handleNewUser = CODE.slice(CODE.indexOf("create or replace function private.handle_new_user"), CODE.indexOf("drop column marketing_opt_in"));
    expect(handleNewUser).not.toMatch(/marketing_opt_in,|marketing_agreed_at/);
    expect(handleNewUser).toMatch(/notify_news, notify_content/);
  });

  it("marketing consent only turns alerts on, never off", () => {
    expect(CODE).toContain("notify_news = notify_news or marketing");
    expect(CODE).toContain("notify_content = notify_content or marketing");
  });

  it("stamps consent time on insert too", () => {
    expect(CODE).toMatch(/if tg_op = 'INSERT' then/);
    expect(CODE).toMatch(/before insert on public\.profiles[\s\S]*stamp_notify_agreed_at/);
  });

  it("subscribers are service-role only and keep only a token hash", () => {
    expect(CODE).toContain("alter table public.newsletter_subscribers enable row level security;");
    expect(CODE).toContain("revoke all on table public.newsletter_subscribers from public, anon, authenticated;");
    expect(CODE).not.toMatch(/create policy/i);
    expect(CODE).not.toMatch(/grant [^;]* to (anon|authenticated)/);
    expect(CODE).toMatch(/confirm_token_hash ~ '\^\[0-9a-f\]\{64\}\$'/);
    expect(CODE).toContain("email = lower(email)");
  });

  it("deliveries belong to exactly one owner and cascade with the subscriber", () => {
    expect(CODE).toContain("check (num_nonnulls(user_id, subscriber_id) = 1)");
    expect(CODE).toMatch(/subscriber_id uuid references public\.newsletter_subscribers \(id\) on delete cascade/);
    expect(CODE).toContain("'newsletter', 'newsletter_confirm'");
  });

  it("purges unconfirmed sign-ups after 7 days on its own cron job", () => {
    expect(CODE).toMatch(/status = 'pending'\s+and coalesce\(confirm_sent_at, created_at\) < now\(\) - interval '7 days'/);
    expect(CODE).toContain("'promptfit-newsletter-pending-purge'");
    expect(CODE).not.toContain("run_retention_purge");
  });
});
