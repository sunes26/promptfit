import { describe, expect, it, vi } from "vitest";
import type { ContentAnnouncement } from "./announcements";
import { readEmailConfig } from "./config";
import { runContentDigest, runNewsDigest } from "./digests";
import type { EmailContext } from "./dispatch";
import { createFakeDb, type FakeAuthUser } from "./fake-db.testing";
import { notifyNewComment } from "./notify-comment";
import type { NewsWeek } from "@/lib/news/schema";

const ON = "00000000-0000-4000-8000-000000000001"; // 켜 둠
const OFF = "00000000-0000-4000-8000-000000000002"; // 꺼 둠
const GONE = "00000000-0000-4000-8000-000000000003"; // 탈퇴(프로필 deleted_at, auth 계정 없음)
const UNCONFIRMED = "00000000-0000-4000-8000-000000000004"; // 이메일 확인 전
const WRITER = "00000000-0000-4000-8000-000000000005"; // 댓글 쓴 사람

const MONDAY_9_KST = new Date("2026-12-14T00:05:00Z");

function profile(id: string, on: boolean, deleted = false): Record<string, unknown> {
  return {
    id,
    nickname: `n-${id.slice(-1)}`,
    notify_news: on,
    notify_content: on,
    notify_comment: on,
    deleted_at: deleted ? "2026-12-01T00:00:00Z" : null,
  };
}

function authUser(id: string, confirmed = true): FakeAuthUser {
  return { id, email: `${id.slice(-4)}@example.com`, email_confirmed_at: confirmed ? "2026-12-01T00:00:00Z" : null };
}

function setup(mode: "send" | "dry_run" = "dry_run") {
  const db = createFakeDb(
    {
      profiles: [profile(ON, true), profile(OFF, false), profile(GONE, true, true), profile(UNCONFIRMED, true), profile(WRITER, true)],
      notification_deliveries: [],
    },
    [authUser(ON), authUser(OFF), authUser(UNCONFIRMED, false), authUser(WRITER)],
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
          EMAIL_UNSUBSCRIBE_SECRET: "s".repeat(40),
        })
      : readEmailConfig({});
  const ctx: EmailContext = { db: db.client, config, siteUrl: "https://promptfit.dev", contactEmail: "help@example.com", fetcher };
  return { db, ctx, fetcher };
}

const WEEK = {
  slug: "2026-12-2w",
  label: "2026년 12월 2주차",
  shortLabel: "12월 2주차",
  publishedAt: "2026-12-14",
  period: { start: "2026-12-07", end: "2026-12-13" },
  title: "이번 주 AI 소식",
  description: "요약",
  readMinutes: 5,
  featuredItemId: 1,
  headlineItemIds: [1],
  items: [{ id: 1, title: "소식", subtitle: "한 줄" }],
} as unknown as NewsWeek;

function deliveriesFor(db: ReturnType<typeof setup>["db"]): Record<string, unknown>[] {
  return db.tables.notification_deliveries ?? [];
}

describe("news digest", () => {
  it("only mails members who turned it on, are not withdrawn and have a confirmed email", async () => {
    const { db, ctx } = setup();
    const result = await runNewsDigest(ctx, WEEK, MONDAY_9_KST);
    expect(result).toEqual({ status: "done", summary: { sent: 0, dryRun: 2, failed: 0, duplicate: 0 } });
    const users = deliveriesFor(db).map((r) => r.user_id).sort();
    expect(users).toEqual([ON, WRITER].sort());
    expect(users).not.toContain(OFF);
    expect(users).not.toContain(GONE);
    expect(users).not.toContain(UNCONFIRMED);
  });

  it("does not send the same week twice", async () => {
    const { db, ctx } = setup();
    await runNewsDigest(ctx, WEEK, MONDAY_9_KST);
    const again = await runNewsDigest(ctx, WEEK, MONDAY_9_KST);
    expect(again).toEqual({ status: "done", summary: { sent: 0, dryRun: 0, failed: 0, duplicate: 2 } });
    expect(deliveriesFor(db)).toHaveLength(2);
  });

  it("never calls the provider in dry-run, and sends one batch with one-click headers when enabled", async () => {
    const dry = setup("dry_run");
    await runNewsDigest(dry.ctx, WEEK, MONDAY_9_KST);
    expect(dry.fetcher).not.toHaveBeenCalled();

    const live = setup("send");
    const result = await runNewsDigest(live.ctx, WEEK, MONDAY_9_KST);
    expect(result).toEqual({ status: "done", summary: { sent: 2, dryRun: 0, failed: 0, duplicate: 0 } });
    expect(live.fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = live.fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails/batch");
    const body = JSON.parse(String(init.body)) as { subject: string; headers: Record<string, string> }[];
    expect(body[0]?.subject.startsWith("(광고) ")).toBe(true);
    expect(body[0]?.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(body[0]?.headers["List-Unsubscribe"]).toMatch(/^<https:\/\/promptfit\.dev\/api\/unsubscribe\?u=/);
    expect(deliveriesFor(live.db).every((r) => r.status === "sent")).toBe(true);
  });

  it("records failures without retrying into duplicates", async () => {
    const live = setup("send");
    live.fetcher.mockImplementation(async () => new Response(JSON.stringify({ name: "rate_limit_exceeded" }), { status: 429 }));
    const result = await runNewsDigest(live.ctx, WEEK, MONDAY_9_KST);
    expect(result).toEqual({ status: "done", summary: { sent: 0, dryRun: 0, failed: 2, duplicate: 0 } });
    expect(deliveriesFor(live.db).map((r) => r.error_code)).toEqual(["rate_limit_exceeded", "rate_limit_exceeded"]);
  });

  it("skips at night, old weeks and missing weeks", async () => {
    const { ctx } = setup();
    expect(await runNewsDigest(ctx, WEEK, new Date("2026-12-14T13:00:00Z"))).toEqual({ status: "skipped", reason: "quiet_hours" });
    expect(await runNewsDigest(ctx, WEEK, new Date("2026-12-22T00:05:00Z"))).toEqual({ status: "skipped", reason: "not_recent" });
    expect(await runNewsDigest(ctx, undefined, MONDAY_9_KST)).toEqual({ status: "skipped", reason: "no_week" });
  });
});

describe("content digest", () => {
  const fresh: ContentAnnouncement = {
    id: "course:x",
    kind: "course",
    title: "새 코스",
    meta: "5개 레슨",
    path: "/courses/x",
    announcedOn: "2026-12-10",
  };

  it("bundles this week's announcements once per member", async () => {
    const { db, ctx } = setup();
    const first = await runContentDigest(ctx, [fresh], new Date("2026-12-14T01:05:00Z"));
    expect(first).toEqual({ status: "done", summary: { sent: 0, dryRun: 2, failed: 0, duplicate: 0 } });
    const second = await runContentDigest(ctx, [fresh], new Date("2026-12-14T02:05:00Z"));
    expect(second).toEqual({ status: "done", summary: { sent: 0, dryRun: 0, failed: 0, duplicate: 2 } });
    expect(deliveriesFor(db).map((r) => r.dedupe_key)).toEqual([`content:2026-12-14:${ON}`, `content:2026-12-14:${WRITER}`]);
  });

  it("skips when nothing is new", async () => {
    const { ctx } = setup();
    const old = { ...fresh, announcedOn: "2026-11-01" };
    expect(await runContentDigest(ctx, [old], new Date("2026-12-14T01:05:00Z"))).toEqual({ status: "skipped", reason: "nothing_new" });
  });
});

describe("comment notification", () => {
  const NOW = new Date("2026-12-10T06:00:30Z");

  function withComment(postAuthor: string, commentAuthor: string, extra: Record<string, unknown> = {}) {
    const s = setup();
    s.db.tables.board_posts = [{ id: 7, title: "내 글", author_id: postAuthor, status: "visible" }];
    s.db.tables.board_comments = [
      { id: 70, post_id: 7, author_id: commentAuthor, parent_id: null, body: "좋아요", status: "visible", created_at: "2026-12-10T06:00:00Z", ...extra },
    ];
    return s;
  }

  it("mails the post author when they turned comment alerts on", async () => {
    const { db, ctx } = withComment(ON, WRITER);
    const summary = await notifyNewComment(ctx, { postId: 7, authorId: WRITER }, NOW);
    expect(summary.dryRun).toBe(1);
    expect(deliveriesFor(db)[0]).toMatchObject({ user_id: ON, kind: "comment", dedupe_key: `comment:7:70:${ON}` });
  });

  it.each([
    ["alerts off", OFF],
    ["withdrawn author", GONE],
    ["unconfirmed email", UNCONFIRMED],
  ])("does not mail when %s", async (_name, author) => {
    const { db, ctx } = withComment(author, WRITER);
    await notifyNewComment(ctx, { postId: 7, authorId: WRITER }, NOW);
    expect(deliveriesFor(db)).toHaveLength(0);
  });

  it("does not mail people about their own comments", async () => {
    const { db, ctx } = withComment(ON, ON);
    await notifyNewComment(ctx, { postId: 7, authorId: ON }, NOW);
    expect(deliveriesFor(db)).toHaveLength(0);
  });

  it("does not mail about hidden comments", async () => {
    const { db, ctx } = withComment(ON, WRITER, { status: "hidden" });
    await notifyNewComment(ctx, { postId: 7, authorId: WRITER }, NOW);
    expect(deliveriesFor(db)).toHaveLength(0);
  });

  it("sends at most one mail per post per hour", async () => {
    const { db, ctx } = withComment(ON, WRITER);
    await notifyNewComment(ctx, { postId: 7, authorId: WRITER }, NOW);
    (db.tables.board_comments ?? []).push({
      id: 71, post_id: 7, author_id: WRITER, parent_id: null, body: "하나 더", status: "visible", created_at: "2026-12-10T06:01:00Z",
    });
    const second = await notifyNewComment(ctx, { postId: 7, authorId: WRITER }, new Date("2026-12-10T06:01:10Z"));
    expect(second).toEqual({ sent: 0, dryRun: 0, failed: 0, duplicate: 0 });
    expect(deliveriesFor(db)).toHaveLength(1);
  });

  it("mails the parent comment author for replies", async () => {
    const { db, ctx } = withComment(WRITER, ON);
    (db.tables.board_comments ?? []).unshift({
      id: 60, post_id: 7, author_id: ON, parent_id: null, body: "원댓글", status: "visible", created_at: "2026-12-10T05:00:00Z",
    });
    (db.tables.board_comments ?? []).push({
      id: 72, post_id: 7, author_id: WRITER, parent_id: 60, body: "답글", status: "visible", created_at: "2026-12-10T06:00:20Z",
    });
    await notifyNewComment(ctx, { postId: 7, authorId: WRITER }, NOW);
    expect(deliveriesFor(db).map((r) => r.user_id)).toEqual([ON]);
  });
});
