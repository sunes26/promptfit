// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { readEmailConfig } from "./config";
import { emailHash } from "./consent";
import { latestPastDeadline, nextReconfirmDeadline, reconfirmDeadlineIfDue, reconfirmDue } from "./consent-cycle";
import { runConsentNotices } from "./consent-notices";
import { runConsentReconfirm } from "./consent-reconfirm";
import type { EmailContext } from "./dispatch";
import { createFakeDb } from "./fake-db.testing";
import { confirmSubscription, requestSubscription } from "./subscribers";
import { applyUnsubscribe } from "./unsubscribe";
import { sendSubscriberConsentNotice } from "./consent-notices";
import { renderConsentNotice, renderConsentReconfirm, type FooterLinks } from "./templates";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";
const SECRET = "s".repeat(40);
const NOW = new Date("2026-12-10T01:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

const LINKS: FooterLinks = {
  unsubscribeUrl: "https://promptfit.dev/unsubscribe?u=1&k=news&s=abc",
  settingsUrl: "https://promptfit.dev/me/settings",
  siteUrl: "https://promptfit.dev",
  contactEmail: "help@example.com",
};

function event(id: number, userId: string, channel: string, action: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    audience: "member",
    user_id: userId,
    channel,
    action,
    source: "settings",
    occurred_at: "2026-12-09T05:00:00Z",
    notice_sent_at: null,
    ...extra,
  };
}

function setup(mode: "send" | "dry_run", fetchStatus: () => number = () => 200) {
  const db = createFakeDb(
    {
      profiles: [
        { id: A, nickname: "가", notify_news: true, notify_content: true, notify_news_agreed_at: "2024-12-25T00:00:00Z", notify_content_agreed_at: "2026-01-01T00:00:00Z", deleted_at: null },
        { id: B, nickname: "나", notify_news: false, notify_content: false, deleted_at: null },
      ],
      notification_deliveries: [],
      newsletter_subscribers: [],
      marketing_consent_events: [
        event(1, A, "news", "opt_in"),
        event(2, A, "content", "opt_in"),
        event(3, B, "news", "opt_out"),
        event(4, C, "news", "opt_in"), // 탈퇴한 회원: 계정이 없다
        event(5, B, "content", "opt_out", { source: "withdraw", notice_sent_at: "2026-12-09T05:00:00Z" }),
      ],
    },
    [
      { id: A, email: "a@example.com", email_confirmed_at: "2026-01-01T00:00:00Z" },
      { id: B, email: "b@example.com", email_confirmed_at: "2026-01-01T00:00:00Z" },
    ],
  );
  const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
    const status = fetchStatus();
    if (status !== 200) return new Response("{}", { status });
    const body = JSON.parse(String(init.body)) as unknown;
    const data = Array.isArray(body) ? body.map((_, i) => ({ id: `msg-${i}` })) : undefined;
    return new Response(JSON.stringify(data ? { data } : { id: "msg-1" }), { status: 200 });
  });
  const config =
    mode === "send"
      ? readEmailConfig({ EMAIL_SENDING_ENABLED: "true", RESEND_API_KEY: "re_test_123456", EMAIL_FROM: "noreply@mail.promptfit.dev", EMAIL_UNSUBSCRIBE_SECRET: SECRET })
      : readEmailConfig({});
  const ctx: EmailContext = { db: db.client, config, siteUrl: "https://promptfit.dev", contactEmail: "help@example.com", fetcher };
  return { db, ctx, fetcher };
}

function events(s: ReturnType<typeof setup>): Record<string, unknown>[] {
  return s.db.tables.marketing_consent_events ?? [];
}
function sentAt(s: ReturnType<typeof setup>, id: number): unknown {
  return events(s).find((e) => e.id === id)?.notice_sent_at;
}
function body(s: ReturnType<typeof setup>, call: number): { subject: string; text: string; headers: Record<string, string> } {
  const [, init] = s.fetcher.mock.calls[call] as [string, RequestInit];
  return JSON.parse(String(init.body)) as { subject: string; text: string; headers: Record<string, string> };
}

describe("emailHash", () => {
  it("is lowercase SHA-256 hex, case-insensitive on the address", () => {
    expect(emailHash("A@Example.com")).toMatch(/^[0-9a-f]{64}$/);
    expect(emailHash("A@Example.com")).toBe(emailHash(" a@example.com "));
  });
});

describe("member consent notices (daily batch)", () => {
  it("sends one mail per member listing every event, then marks only those events", async () => {
    const s = setup("send");
    const result = await runConsentNotices(s.ctx, NOW);
    expect(result).toMatchObject({ users: 3, skipped: 1, summary: { sent: 2, failed: 0 } });
    expect(s.fetcher).toHaveBeenCalledTimes(2);

    const mailA = body(s, 0);
    expect(mailA.subject).toBe("[프롬핏] 광고성 정보 수신 동의 처리 결과 안내");
    expect(mailA.subject).not.toContain("(광고)");
    expect(mailA.text).toContain("2026.12.09 · 뉴스 브리핑 메일 · 수신 동의");
    expect(mailA.text).toContain("새 코스·가이드 알림 · 수신 동의");
    expect(mailA.text).toContain("뉴스 브리핑 메일: 앞으로 받아요");
    expect(mailA.text).toContain("help@example.com");
    expect(mailA.text).not.toContain("수신 거부:");
    expect(mailA.headers).toEqual({});
    expect(body(s, 1).text).toContain("뉴스 브리핑 메일 · 수신 거부(철회)");
    expect(body(s, 1).text).toContain("앞으로 보내지 않아요");

    expect([1, 2, 3, 4].map((id) => sentAt(s, id) !== null)).toEqual([true, true, true, true]);
    expect(sentAt(s, 5)).toBe("2026-12-09T05:00:00Z"); // 탈퇴 철회 이력은 그대로
    const keys = (s.db.tables.notification_deliveries ?? []).map((r) => r.dedupe_key);
    expect(keys).toEqual([`consent_notice:${A}:2:2026-12-10`, `consent_notice:${B}:3:2026-12-10`]);
  });

  it("leaves failed events pending and retries them the next day under a new date key", async () => {
    let status = 500;
    const s = setup("send", () => status);
    const first = await runConsentNotices(s.ctx, NOW);
    expect(first.summary.failed).toBe(2);
    expect(sentAt(s, 1)).toBeNull();
    expect(sentAt(s, 3)).toBeNull();
    expect(sentAt(s, 4)).not.toBeNull(); // 알릴 곳 없는 이력은 정리

    status = 200;
    const second = await runConsentNotices(s.ctx, new Date(NOW.getTime() + DAY));
    expect(second.summary).toMatchObject({ sent: 2, failed: 0 });
    expect(sentAt(s, 1)).not.toBeNull();
    expect(sentAt(s, 3)).not.toBeNull();
  });

  it("in dry-run records dry_run deliveries but keeps events pending so mail goes out once sending is on", async () => {
    const s = setup("dry_run");
    const result = await runConsentNotices(s.ctx, NOW);
    expect(result.summary).toMatchObject({ sent: 0, dryRun: 2 });
    expect(s.fetcher).not.toHaveBeenCalled();
    expect(sentAt(s, 1)).toBeNull();
    expect(sentAt(s, 3)).toBeNull();
    expect((s.db.tables.notification_deliveries ?? []).every((r) => r.status === "dry_run")).toBe(true);
  });

  it("does not resend an already notified member", async () => {
    const s = setup("send");
    await runConsentNotices(s.ctx, NOW);
    s.fetcher.mockClear();
    const again = await runConsentNotices(s.ctx, new Date(NOW.getTime() + DAY));
    expect(again.users).toBe(0);
    expect(s.fetcher).not.toHaveBeenCalled();
  });
});

describe("guest consent notices (immediate)", () => {
  it("confirming sends a notice to the subscriber and marks it", async () => {
    const s = setup("send");
    s.db.tables.marketing_consent_events = [];
    const req = await requestSubscription(s.ctx.db, "guest@example.com", NOW);
    if (req.action !== "confirm") throw new Error("expected confirm");
    const outcome = await confirmSubscription(s.ctx.db, req.token, NOW);
    if (outcome.status !== "confirmed") throw new Error("expected confirmed");
    await sendSubscriberConsentNotice(s.ctx, { subscriberId: outcome.id, email: outcome.email, action: "opt_in", source: "confirm", now: NOW });

    const mail = body(s, 0);
    expect(mail.text).toContain("2026.12.10 · 뉴스 브리핑 메일 · 수신 동의");
    expect(mail.headers).toEqual({});
    expect(events(s)).toHaveLength(1);
    expect(events(s)[0]).toMatchObject({ audience: "subscriber", subscriber_id: outcome.id, channel: "newsletter", action: "opt_in", source: "confirm", notice_sent_at: NOW.toISOString() });
    expect(events(s)[0]?.email_hash).toBe(emailHash("guest@example.com"));
    expect(JSON.stringify(events(s))).not.toContain("guest@example.com");
  });

  it("unsubscribing sends the notice BEFORE the subscriber row is deleted", async () => {
    const s = setup("send");
    s.db.tables.marketing_consent_events = [];
    const rowsWhenSent: number[] = [];
    const seen = s.fetcher.getMockImplementation();
    s.fetcher.mockImplementation(async (url, init) => {
      rowsWhenSent.push((s.db.tables.newsletter_subscribers ?? []).length);
      return (seen as NonNullable<typeof seen>)(url, init);
    });
    const req = await requestSubscription(s.ctx.db, "bye@example.com", NOW);
    if (req.action !== "confirm") throw new Error("expected confirm");
    await confirmSubscription(s.ctx.db, req.token, NOW);

    await applyUnsubscribe(s.ctx.db, { userId: req.subscriberId, kind: "newsletter" }, async (sub) => {
      await sendSubscriberConsentNotice(s.ctx, { subscriberId: sub.id, email: sub.email, action: "opt_out", source: "unsubscribe", now: NOW });
    });
    expect(rowsWhenSent).toEqual([1]);
    expect(s.db.tables.newsletter_subscribers).toHaveLength(0);
    expect(body(s, 0).text).toContain("수신 거부(철회)");
    expect(events(s)[0]).toMatchObject({ action: "opt_out", source: "unsubscribe" });
  });

  it("in dry-run leaves the guest event unmarked", async () => {
    const s = setup("dry_run");
    s.db.tables.marketing_consent_events = [];
    await sendSubscriberConsentNotice(s.ctx, { subscriberId: A, email: "g@example.com", action: "opt_in", source: "confirm", now: NOW });
    expect(events(s)[0]?.notice_sent_at ?? null).toBeNull();
  });
});

describe("guest notice retry by the daily cron", () => {
  it("keeps the event and email when sending fails, then retries and clears the email on send", async () => {
    let status = 500;
    const s = setup("send", () => status);
    s.db.tables.marketing_consent_events = [];
    await sendSubscriberConsentNotice(s.ctx, { subscriberId: A, email: "g@example.com", action: "opt_in", source: "confirm", now: NOW });
    expect(events(s)[0]?.notice_sent_at ?? null).toBeNull();
    expect(events(s)[0]?.notice_email).toBe("g@example.com");
    s.db.tables.newsletter_subscribers = [{ id: A, email: "g@example.com", status: "confirmed" }];

    status = 200;
    const result = await runConsentNotices(s.ctx, new Date(NOW.getTime() + DAY));
    expect(result).toMatchObject({ subscribers: 1, summary: { sent: 1 } });
    expect(events(s)[0]).toMatchObject({ notice_sent_at: new Date(NOW.getTime() + DAY).toISOString(), notice_email: null });
    const rows = s.db.tables.notification_deliveries ?? [];
    expect(rows.at(-1)).toMatchObject({ subscriber_id: A, status: "sent", dedupe_key: `consent_notice:sub:1:2026-12-11` });
  });

  it("uses an owner-less delivery when the subscriber row is already gone", async () => {
    const s = setup("send");
    s.db.tables.marketing_consent_events = [
      { id: 7, audience: "subscriber", subscriber_id: B, channel: "newsletter", action: "opt_out", source: "unsubscribe", occurred_at: "2026-12-09T05:00:00Z", notice_sent_at: null, notice_email: "gone@example.com" },
      { id: 8, audience: "subscriber", subscriber_id: C, channel: "newsletter", action: "opt_out", source: "unsubscribe", occurred_at: "2026-11-01T05:00:00Z", notice_sent_at: null, notice_email: null },
    ];
    const result = await runConsentNotices(s.ctx, NOW);
    expect(result).toMatchObject({ subscribers: 1, summary: { sent: 1 } });
    expect(body(s, 0).text).toContain("뉴스 브리핑 메일 · 수신 거부(철회)");
    expect(s.db.tables.notification_deliveries?.[0]).toMatchObject({ user_id: null, subscriber_id: null, kind: "consent_notice", status: "sent" });
    expect(sentAt(s, 7)).not.toBeNull();
    expect(events(s).find((e) => e.id === 7)?.notice_email).toBeNull();
    expect(sentAt(s, 8)).toBeNull(); // 안내용 이메일이 이미 비워진 이력은 그대로
  });
});

describe("member notice dry-run then send", () => {
  it("goes out the next day once sending is on", async () => {
    const s = setup("dry_run");
    await runConsentNotices(s.ctx, NOW);
    const live = setup("send");
    const ctx = { ...live.ctx, db: s.ctx.db };
    const result = await runConsentNotices(ctx, new Date(NOW.getTime() + DAY));
    expect(result.summary).toMatchObject({ sent: 2, failed: 0 });
    expect(sentAt(s, 1)).not.toBeNull();
  });
});

describe("2-year reconfirm window", () => {
  const agreed = new Date("2024-12-25T00:00:00Z");

  it("sends from 30 days before the 2-year date, not earlier, and rolls to the next cycle afterwards", () => {
    expect(nextReconfirmDeadline(agreed, NOW).toISOString()).toBe("2026-12-25T00:00:00.000Z");
    expect(reconfirmDeadlineIfDue(agreed, new Date("2026-11-26T00:00:00Z"))).not.toBeNull(); // 29일 전
    expect(reconfirmDeadlineIfDue(agreed, new Date("2026-11-24T00:00:00Z"))).toBeNull(); // 31일 전
    expect(nextReconfirmDeadline(agreed, new Date("2026-12-26T00:00:00Z")).toISOString()).toBe("2028-12-25T00:00:00.000Z");
    expect(reconfirmDeadlineIfDue(agreed, new Date("2026-12-26T00:00:00Z"))).toBeNull();
  });

  it("finds the most recent past deadline and the missed-cycle window", () => {
    expect(latestPastDeadline(agreed, new Date("2026-12-24T00:00:00Z"))).toBeNull();
    expect(latestPastDeadline(agreed, new Date("2027-01-01T00:00:00Z"))?.toISOString()).toBe("2026-12-25T00:00:00.000Z");
    expect(reconfirmDue(agreed, new Date("2027-01-01T00:00:00Z"))).toMatchObject({ missed: true });
    expect(reconfirmDue(agreed, new Date("2026-12-10T00:00:00Z"))).toMatchObject({ missed: false });
    expect(reconfirmDue(agreed, new Date("2027-06-22T00:00:00Z"))).toMatchObject({ missed: true }); // 179일
    expect(reconfirmDue(agreed, new Date("2027-06-24T00:00:00Z"))).toBeNull(); // 181일
    expect(reconfirmDue(agreed, new Date("2025-06-01T00:00:00Z"))).toBeNull();
  });

  it("treats Feb 29 as Feb 28 in non-leap years", () => {
    expect(nextReconfirmDeadline(new Date("2024-02-29T00:00:00Z"), new Date("2025-01-01T00:00:00Z")).toISOString()).toBe("2026-02-28T00:00:00.000Z");
  });

  it("mails due members once per cycle with an unsubscribe link, and skips the rest", async () => {
    const s = setup("send");
    s.db.tables.marketing_consent_events = [];
    const first = await runConsentReconfirm(s.ctx, NOW);
    expect(first).toMatchObject({ sent: 1, failed: 0 });
    const mail = body(s, 0);
    expect(mail.subject).toBe("[프롬핏] 광고성 정보 수신 동의 확인 안내");
    expect(mail.text).toContain("2024.12.25에 동의한 뉴스 브리핑 메일");
    expect(mail.text).not.toContain("새 코스·가이드 알림"); // 동의한 지 2년이 안 됐다
    expect(mail.headers["List-Unsubscribe"]).toContain("k=news");
    expect(mail.text).toContain("수신 거부:");
    expect(mail.text).toContain("/me/settings");

    const again = await runConsentReconfirm(s.ctx, new Date(NOW.getTime() + DAY));
    expect(again).toMatchObject({ sent: 0, dryRun: 0, failed: 0 });
    expect(s.fetcher).toHaveBeenCalledTimes(1);
    expect((s.db.tables.notification_deliveries ?? [])[0]?.dedupe_key).toBe(`consent_reconfirm:member:${A}:news-2026-12-25:2026-12-10`);
  });

  it("dry-run does not complete the cycle: the mail goes out the day sending is turned on", async () => {
    const s = setup("dry_run");
    s.db.tables.marketing_consent_events = [];
    expect(await runConsentReconfirm(s.ctx, NOW)).toMatchObject({ sent: 0, dryRun: 1 });
    expect(await runConsentReconfirm(s.ctx, new Date(NOW.getTime() + DAY))).toMatchObject({ sent: 0, dryRun: 1 });
    const live = setup("send");
    const ctx = { ...live.ctx, db: s.ctx.db };
    expect(await runConsentReconfirm(ctx, new Date(NOW.getTime() + 2 * DAY))).toMatchObject({ sent: 1, failed: 0 });
    expect(live.fetcher).toHaveBeenCalledTimes(1);
    expect(await runConsentReconfirm(ctx, new Date(NOW.getTime() + 3 * DAY))).toMatchObject({ sent: 0 });
  });

  it("retries a failed send the next day", async () => {
    let status = 500;
    const s = setup("send", () => status);
    s.db.tables.marketing_consent_events = [];
    expect((await runConsentReconfirm(s.ctx, NOW)).failed).toBe(1);
    status = 200;
    expect((await runConsentReconfirm(s.ctx, new Date(NOW.getTime() + DAY))).sent).toBe(1);
  });

  it("catches up a cycle whose deadline passed while sending was off (within 180 days), once", async () => {
    const s = setup("send");
    s.db.tables.marketing_consent_events = [];
    const late = new Date("2027-03-01T01:00:00Z"); // 마감 2026-12-25 → 66일 지남
    expect(await runConsentReconfirm(s.ctx, late)).toMatchObject({ sent: 1 });
    expect(await runConsentReconfirm(s.ctx, new Date(late.getTime() + DAY))).toMatchObject({ sent: 0 });
    const tooLate = setup("send");
    tooLate.db.tables.marketing_consent_events = [];
    expect(await runConsentReconfirm(tooLate.ctx, new Date("2027-08-01T01:00:00Z"))).toMatchObject({ sent: 0 });
  });

  it("mails confirmed guests from their confirmation date", async () => {
    const s = setup("send");
    s.db.tables.profiles = [];
    s.db.tables.newsletter_subscribers = [
      { id: B, email: "g@example.com", status: "confirmed", confirmed_at: "2024-12-30T00:00:00Z" },
      { id: C, email: "new@example.com", status: "confirmed", confirmed_at: "2026-06-01T00:00:00Z" },
    ];
    const result = await runConsentReconfirm(s.ctx, NOW);
    expect(result.sent).toBe(1);
    const mail = body(s, 0);
    expect(mail.headers["List-Unsubscribe"]).toContain("k=newsletter");
    expect(mail.text).not.toContain("/me/settings");
    expect(s.db.tables.notification_deliveries?.[0]?.dedupe_key).toBe(`consent_reconfirm:sub:${B}:2026-12-30:2026-12-10`);
  });
});

describe("consent templates", () => {
  const notice = renderConsentNotice(
    { items: [{ label: "뉴스 브리핑 메일", action: "opt_in", date: "2026.12.10" }], result: "뉴스 브리핑 메일: 앞으로 받아요" },
    LINKS,
  );

  it("notice is not an ad, names the sender, date and result, and has no unsubscribe link", () => {
    for (const out of [notice.subject, notice.html, notice.text]) expect(out).not.toContain("(광고)");
    expect(notice.text).toContain("프롬핏");
    expect(notice.text).toContain("2026.12.10");
    expect(notice.text).toContain("처리 결과: 뉴스 브리핑 메일: 앞으로 받아요");
    expect(notice.text).toContain("help@example.com");
    expect(notice.html).not.toContain("수신 거부</a>");
    expect(notice.text).not.toContain("수신 거부:");
  });

  it("reconfirm carries the unsubscribe url and explains how to keep or withdraw", () => {
    const out = renderConsentReconfirm({ items: [{ label: "뉴스 브리핑 메일", agreedDate: "2024.12.25" }], audience: "member" }, LINKS);
    expect(out.subject).not.toContain("(광고)");
    expect(out.html).toContain("https://promptfit.dev/unsubscribe?u=1&amp;k=news&amp;s=abc");
    expect(out.text).toContain("아무것도 하지 않아도");
    expect(out.text).toContain("2024.12.25에 동의한 뉴스 브리핑 메일");
    expect(out.text).toContain("프롬핏");
  });
});
