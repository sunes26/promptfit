// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { readEmailConfig } from "./config";
import { runNewsDigest } from "./digests";
import type { EmailContext } from "./dispatch";
import { createFakeDb } from "./fake-db.testing";
import { confirmUrl, isNewsletterSignupOpen, sendConfirmEmail } from "./newsletter";
import {
  confirmSubscription,
  hashToken,
  normalizeEmail,
  requestSubscription,
} from "./subscribers";
import { applyUnsubscribe } from "./unsubscribe";
import { signUnsubscribe, verifyUnsubscribe } from "./unsubscribe-token";
import type { NewsWeek } from "@/lib/news/schema";

const MEMBER = "00000000-0000-4000-8000-000000000001";
const SECRET = "s".repeat(40);
const NOW = new Date("2026-12-10T03:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const MONDAY_9_KST = new Date("2026-12-14T00:05:00Z");

const WEEK = {
  slug: "2026-12-2w",
  label: "2026년 12월 2주차",
  publishedAt: "2026-12-14",
  title: "이번 주 AI 소식",
  description: "요약",
  items: [{ id: 1, title: "소식", subtitle: "한 줄" }],
} as unknown as NewsWeek;

function setup(mode: "send" | "dry_run" = "dry_run") {
  const db = createFakeDb(
    {
      profiles: [{ id: MEMBER, nickname: "회원", notify_news: true, notify_content: false, notify_comment: false, deleted_at: null }],
      notification_deliveries: [],
      newsletter_subscribers: [],
    },
    [{ id: MEMBER, email: "member@example.com", email_confirmed_at: "2026-12-01T00:00:00Z" }],
  );
  const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as unknown;
    const data = Array.isArray(body) ? body.map((_, i) => ({ id: `msg-${i}` })) : undefined;
    return new Response(JSON.stringify(data ? { data } : { id: "msg-1" }), { status: 200 });
  });
  const config =
    mode === "send"
      ? readEmailConfig({
          EMAIL_SENDING_ENABLED: "true",
          RESEND_API_KEY: "re_test_123456",
          EMAIL_FROM: "프롬핏 <noreply@mail.promptfit.dev>",
          EMAIL_UNSUBSCRIBE_SECRET: SECRET,
        })
      : readEmailConfig({});
  const ctx: EmailContext = { db: db.client, config, siteUrl: "https://promptfit.dev", contactEmail: "help@example.com", fetcher };
  return { db, ctx, fetcher };
}

function subscribers(db: ReturnType<typeof setup>["db"]): Record<string, unknown>[] {
  return db.tables.newsletter_subscribers ?? [];
}

async function subscribeAndConfirm(s: ReturnType<typeof setup>, email: string): Promise<string> {
  const outcome = await requestSubscription(s.ctx.db, email, NOW);
  if (outcome.action !== "confirm") throw new Error("expected confirm");
  expect((await confirmSubscription(s.ctx.db, outcome.token, NOW)).status).toBe("confirmed");
  return outcome.subscriberId;
}

describe("normalizeEmail", () => {
  it.each([
    [" Me@Example.COM ", "me@example.com"],
    ["a.b+tag@sub.example.co.kr", "a.b+tag@sub.example.co.kr"],
  ])("accepts %s", (raw, expected) => {
    expect(normalizeEmail(raw)).toBe(expected);
  });

  it.each(["", "no-at", "a@b", "a@-b.com", "a b@example.com", `${"a".repeat(250)}@x.com`, 42, null])("rejects %s", (raw) => {
    expect(normalizeEmail(raw)).toBeNull();
  });
});

describe("double opt-in", () => {
  it("stores a pending row with only the token hash, then confirms once", async () => {
    const s = setup();
    const outcome = await requestSubscription(s.ctx.db, "new@example.com", NOW);
    expect(outcome.action).toBe("confirm");
    if (outcome.action !== "confirm") return;
    const row = subscribers(s.db)[0];
    expect(row).toMatchObject({ email: "new@example.com", status: "pending", confirm_token_hash: hashToken(outcome.token) });
    expect(JSON.stringify(row)).not.toContain(outcome.token);

    expect(await confirmSubscription(s.ctx.db, outcome.token, NOW)).toMatchObject({ status: "confirmed", email: "new@example.com" });
    expect(subscribers(s.db)[0]).toMatchObject({ status: "confirmed", confirm_token_hash: null, confirmed_at: NOW.toISOString() });
    expect(await confirmSubscription(s.ctx.db, outcome.token, NOW)).toEqual({ status: "invalid" });
  });

  it("issues a fresh token when asked again before confirming; the old link stops working", async () => {
    const s = setup();
    const first = await requestSubscription(s.ctx.db, "again@example.com", NOW);
    const second = await requestSubscription(s.ctx.db, "again@example.com", new Date(NOW.getTime() + 60_000));
    if (first.action !== "confirm" || second.action !== "confirm") throw new Error("expected confirm");
    expect(second.subscriberId).toBe(first.subscriberId);
    expect(subscribers(s.db)).toHaveLength(1);
    expect(await confirmSubscription(s.ctx.db, first.token, NOW)).toEqual({ status: "invalid" });
    expect((await confirmSubscription(s.ctx.db, second.token, NOW)).status).toBe("confirmed");
  });

  it("does nothing for an address that is already confirmed", async () => {
    const s = setup();
    await subscribeAndConfirm(s, "done@example.com");
    expect(await requestSubscription(s.ctx.db, "done@example.com", NOW)).toEqual({ action: "already" });
  });

  it("rejects links older than 7 days and malformed tokens", async () => {
    const s = setup();
    const outcome = await requestSubscription(s.ctx.db, "late@example.com", NOW);
    if (outcome.action !== "confirm") throw new Error("expected confirm");
    expect(await confirmSubscription(s.ctx.db, outcome.token, new Date(NOW.getTime() + 8 * DAY))).toEqual({ status: "invalid" });
    expect(await confirmSubscription(s.ctx.db, "short", NOW)).toEqual({ status: "invalid" });
    expect(subscribers(s.db)[0]?.status).toBe("pending");
  });
});

describe("confirmation mail", () => {
  it("is recorded as dry_run against the subscriber and never calls the provider", async () => {
    const s = setup("dry_run");
    const outcome = await requestSubscription(s.ctx.db, "dry@example.com", NOW);
    if (outcome.action !== "confirm") throw new Error("expected confirm");
    const summary = await sendConfirmEmail(s.ctx, { subscriberId: outcome.subscriberId, email: "dry@example.com", token: outcome.token });
    expect(summary).toEqual({ sent: 0, dryRun: 1, failed: 0, duplicate: 0 });
    expect(s.fetcher).not.toHaveBeenCalled();
    const row = s.db.tables.notification_deliveries?.[0];
    expect(row).toMatchObject({ user_id: null, subscriber_id: outcome.subscriberId, kind: "newsletter_confirm", status: "dry_run" });
    expect(String(row?.dedupe_key)).not.toContain(outcome.token);
  });

  it("is not an ad: no (광고), no unsubscribe header, carries the confirm link", async () => {
    const s = setup("send");
    const outcome = await requestSubscription(s.ctx.db, "live@example.com", NOW);
    if (outcome.action !== "confirm") throw new Error("expected confirm");
    await sendConfirmEmail(s.ctx, { subscriberId: outcome.subscriberId, email: "live@example.com", token: outcome.token });
    const [url, init] = s.fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    const body = JSON.parse(String(init.body)) as { subject: string; html: string; text: string; headers?: Record<string, string> };
    expect(body.subject.startsWith("(광고)")).toBe(false);
    expect(body.headers).toEqual({});
    expect(body.text).toContain(confirmUrl("https://promptfit.dev", outcome.token));
    expect(body.text).not.toContain("수신 거부:");
    expect(body.text).not.toContain("/me/settings");
  });
});

describe("news digest with subscribers", () => {
  it("mails confirmed subscribers once per week, skips pending ones and member duplicates", async () => {
    const s = setup();
    const confirmed = await subscribeAndConfirm(s, "reader@example.com");
    await subscribeAndConfirm(s, "member@example.com"); // 회원과 같은 주소 → 회원으로만 한 통
    await requestSubscription(s.ctx.db, "pending@example.com", NOW);

    const result = await runNewsDigest(s.ctx, WEEK, MONDAY_9_KST);
    expect(result).toEqual({ status: "done", summary: { sent: 0, dryRun: 2, failed: 0, duplicate: 0 } });
    const rows = s.db.tables.notification_deliveries ?? [];
    expect(rows.map((r) => r.dedupe_key)).toEqual([`news:${WEEK.slug}:${MEMBER}`, `newsletter:${WEEK.slug}:${confirmed}`]);

    const again = await runNewsDigest(s.ctx, WEEK, MONDAY_9_KST);
    expect(again).toEqual({ status: "done", summary: { sent: 0, dryRun: 0, failed: 0, duplicate: 2 } });
  });

  it("subscriber mails are ads with a one-click newsletter unsubscribe and no member settings link", async () => {
    const s = setup("send");
    s.db.tables.profiles = [];
    const id = await subscribeAndConfirm(s, "reader@example.com");
    await runNewsDigest(s.ctx, WEEK, MONDAY_9_KST);
    const [, init] = s.fetcher.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { subject: string; text: string; headers: Record<string, string> };
    expect(body.subject.startsWith("(광고) ")).toBe(true);
    expect(body.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(body.headers["List-Unsubscribe"]).toContain(`u=${id}`);
    expect(body.headers["List-Unsubscribe"]).toContain("k=newsletter");
    expect(body.text).toContain("구독을 확인한 분께");
    expect(body.text).not.toContain("/me/settings");
  });

  it("still keeps quiet hours for subscribers", async () => {
    const s = setup();
    await subscribeAndConfirm(s, "reader@example.com");
    expect(await runNewsDigest(s.ctx, WEEK, new Date("2026-12-14T13:00:00Z"))).toEqual({ status: "skipped", reason: "quiet_hours" });
    expect(s.db.tables.notification_deliveries).toHaveLength(0);
  });
});

describe("newsletter unsubscribe", () => {
  it("verifies a newsletter link and deletes the subscriber row (and only it)", async () => {
    const s = setup();
    const id = await subscribeAndConfirm(s, "bye@example.com");
    await subscribeAndConfirm(s, "stay@example.com");
    const request = verifyUnsubscribe(SECRET, { u: id, k: "newsletter", s: signUnsubscribe(SECRET, id, "newsletter") });
    expect(request).toEqual({ userId: id, kind: "newsletter" });
    await applyUnsubscribe(s.ctx.db, request!);
    expect(subscribers(s.db).map((r) => r.email)).toEqual(["stay@example.com"]);
    // 이미 지운 뒤 다시 눌러도 성공
    await expect(applyUnsubscribe(s.ctx.db, request!)).resolves.toBeUndefined();
  });

  it("a member news signature cannot unsubscribe a newsletter row and vice versa", () => {
    const id = "1f8fad5b-d9cb-469f-a165-70867728950e";
    expect(verifyUnsubscribe(SECRET, { u: id, k: "newsletter", s: signUnsubscribe(SECRET, id, "news") })).toBeNull();
    expect(verifyUnsubscribe(SECRET, { u: id, k: "news", s: signUnsubscribe(SECRET, id, "newsletter") })).toBeNull();
  });
});

describe("signup gate", () => {
  it("opens only when mail can really be sent, or for a local preview", () => {
    const dry = readEmailConfig({});
    expect(isNewsletterSignupOpen(dry, {})).toBe(false);
    expect(isNewsletterSignupOpen(dry, { NEWSLETTER_SIGNUP_PREVIEW: "true" })).toBe(true);
    expect(isNewsletterSignupOpen(dry, { NEWSLETTER_SIGNUP_PREVIEW: "1" })).toBe(false);
    const live = readEmailConfig({
      EMAIL_SENDING_ENABLED: "true",
      RESEND_API_KEY: "re_test_123456",
      EMAIL_FROM: "noreply@mail.promptfit.dev",
      EMAIL_UNSUBSCRIBE_SECRET: SECRET,
    });
    expect(isNewsletterSignupOpen(live, {})).toBe(true);
  });
});
