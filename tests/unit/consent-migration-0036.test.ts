import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const SQL = readFileSync(resolve(process.cwd(), "supabase/migrations/0036_consent_notices.sql"), "utf8");
const CODE = SQL.split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");

describe("0036 consent notices (static)", () => {
  it("is service-role only: RLS on, no policies, client roles revoked", () => {
    expect(CODE).toContain("alter table public.marketing_consent_events enable row level security;");
    expect(CODE).toContain("revoke all on table public.marketing_consent_events from public, anon, authenticated;");
    expect(CODE).toContain("to service_role;");
    expect(CODE).not.toMatch(/create policy/i);
    expect(CODE).not.toMatch(/grant [^;]* to (anon|authenticated)/);
  });

  it("stores only a SHA-256 hash of the email, never the address", () => {
    expect(CODE).toMatch(/email_hash text not null check \(email_hash ~ '\^\[0-9a-f\]\{64\}\$'\)/);
    expect(CODE).not.toMatch(/\bemail text\b/);
    expect(CODE).toContain("encode(sha256(convert_to(lower(member_email), 'UTF8')), 'hex')");
  });

  it("keeps history without foreign keys and ties each row to exactly one audience owner", () => {
    expect(CODE).not.toMatch(/(user_id|subscriber_id) uuid references/);
    expect(CODE).toContain("check ((audience = 'member') = (user_id is not null))");
    expect(CODE).toContain("check ((audience = 'subscriber') = (subscriber_id is not null))");
    expect(CODE).toMatch(/channel in \('news', 'content', 'newsletter'\)/);
    expect(CODE).toMatch(/source in \('signup', 'settings', 'confirm', 'unsubscribe', 'withdraw'\)/);
  });

  it("logs profile changes on insert and update, with withdraw pre-marked as notified", () => {
    expect(CODE).toMatch(/after insert or update of notify_news, notify_content on public\.profiles/);
    expect(CODE).toMatch(/security definer\s+set search_path = ''/);
    expect(CODE).toContain("src := 'withdraw'");
    expect(CODE).toMatch(/case when src = 'withdraw' then now\(\) else null end/);
    expect(CODE).toMatch(/old\.terms_agreed_at is null and new\.terms_agreed_at is not null/);
    expect(CODE).toContain("if member_email is null or member_email = ''");
  });

  it("keeps the five old delivery kinds and adds the two new ones", () => {
    const kinds = CODE.slice(CODE.indexOf("notification_deliveries_kind_check\n    check"));
    for (const k of ["comment", "news", "content", "newsletter", "newsletter_confirm", "consent_notice", "consent_reconfirm"]) {
      expect(kinds).toContain(`'${k}'`);
    }
    expect(CODE).toContain("drop constraint notification_deliveries_kind_check");
  });

  it("holds the guest notice email only until the notice is sent, at most 14 days", () => {
    expect(CODE).toMatch(/notice_email text check/);
    expect(CODE).toContain("notice_email is null or (audience = 'subscriber' and notice_sent_at is null)");
    expect(CODE).toMatch(/set notice_email = null\s+where notice_email is not null\s+and occurred_at < now\(\) - interval '14 days'/);
    expect(CODE).toMatch(/with cleared as \(\s+update public\.marketing_consent_events/);
  });

  it("lets consent_notice deliveries have no owner (unsubscribed guest) but nothing else", () => {
    expect(CODE).toContain("drop constraint notification_deliveries_one_owner");
    expect(CODE).toMatch(/num_nonnulls\(user_id, subscriber_id\) = 1\s+or \(kind = 'consent_notice' and num_nonnulls\(user_id, subscriber_id\) = 0\)/);
  });

  it("purges events after 3 years on its own cron job", () => {
    expect(CODE).toContain("occurred_at < now() - interval '3 years'");
    expect(CODE).toContain("'promptfit-consent-events-purge'");
    expect(CODE).toContain("'30 19 * * *'");
    expect(CODE).not.toContain("run_retention_purge");
  });
});
