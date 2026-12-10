import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0032_notification_deliveries.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0032 notification deliveries (static)", () => {
  it("keeps one row per dedupe key", () => {
    expect(CODE).toMatch(/constraint notification_deliveries_dedupe_key_key unique \(dedupe_key\)/);
  });

  it("is service-role only: RLS on, no policies, client roles revoked", () => {
    expect(CODE).toContain("alter table public.notification_deliveries enable row level security;");
    expect(CODE).toContain("revoke all on table public.notification_deliveries from public, anon, authenticated;");
    expect(CODE).not.toMatch(/create policy/i);
    expect(CODE).not.toMatch(/grant [^;]* to (anon|authenticated)/);
  });

  it("stamps consent times by trigger and fills existing opt-ins before the trigger exists", () => {
    expect(CODE.indexOf("set notify_news_agreed_at = now()")).toBeLessThan(CODE.indexOf("create trigger profiles_stamp_notify_agreed_at"));
    expect(CODE).toMatch(/new\.notify_news_agreed_at := case when new\.notify_news then now\(\) else null end;/);
  });

  it("purges logs after one year on its own cron job", () => {
    expect(CODE).toContain("interval '1 year'");
    expect(CODE).toContain("'promptfit-notification-deliveries-purge'");
    expect(CODE).not.toContain("run_retention_purge");
  });
});
