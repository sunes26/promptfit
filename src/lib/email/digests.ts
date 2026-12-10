import "server-only";

import { newsWeekPath } from "@/lib/news/paths";
import type { NewsWeek } from "@/lib/news/schema";
import { ANNOUNCEMENT_KIND_LABEL, type ContentAnnouncement } from "./announcements";
import { dispatch, type DispatchSummary, type EmailContext, type PlannedEmail } from "./dispatch";
import { optedInProfiles, resolveRecipients, type Recipient } from "./recipients";
import { isAdQuietHour, isWithinLastDays, kstWeekMonday } from "./schedule";
import { confirmedSubscribers, type ConfirmedSubscriber } from "./subscribers";
import { renderContentEmail, renderNewsEmail } from "./templates";

export type DigestResult =
  | { readonly status: "skipped"; readonly reason: string }
  | { readonly status: "done"; readonly summary: DispatchSummary };

const RECENT_DAYS = 7;
const NEWS_ITEMS_MAX = 5;

function skipped(reason: string): DigestResult {
  return { status: "skipped", reason };
}

/** 회원과 같은 주소의 구독자는 빼서 한 사람이 같은 주에 두 통 받지 않게 한다(대소문자 무시). */
export function subscribersNotMembers(
  subscribers: readonly ConfirmedSubscriber[],
  members: readonly Recipient[],
): readonly ConfirmedSubscriber[] {
  const memberEmails = new Set(members.map((m) => m.email.toLowerCase()));
  return subscribers.filter((s) => !memberEmails.has(s.email.toLowerCase()));
}

/**
 * 최신 주차가 지난 7일 안에 발행됐으면 보낸다. 주차마다 한 사람에 한 통.
 *  - 회원: notify_news를 켠 사람
 *  - 비회원: 구독 확인을 마친 사람(0035)
 */
export async function runNewsDigest(ctx: EmailContext, latest: NewsWeek | undefined, now: Date = new Date()): Promise<DigestResult> {
  if (isAdQuietHour(now)) return skipped("quiet_hours");
  if (!latest) return skipped("no_week");
  if (!isWithinLastDays(latest.publishedAt, now, RECENT_DAYS)) return skipped("not_recent");

  const members = await resolveRecipients(ctx.db, await optedInProfiles(ctx.db, "notify_news"));
  const subscribers = subscribersNotMembers(await confirmedSubscribers(ctx.db), members);
  const weekUrl = `${ctx.siteUrl}${newsWeekPath(latest.slug)}`;
  const items = latest.items.slice(0, NEWS_ITEMS_MAX).map((item) => ({ title: item.title, summary: item.subtitle }));
  const input = { weekLabel: latest.label, title: latest.title, description: latest.description, items, weekUrl };
  const memberPlans: PlannedEmail[] = members.map((r: Recipient) => ({
    owner: { userId: r.userId },
    to: r.email,
    kind: "news",
    dedupeKey: `news:${latest.slug}:${r.userId}`,
    render: (links) => renderNewsEmail(input, links, "member"),
  }));
  const subscriberPlans: PlannedEmail[] = subscribers.map((s) => ({
    owner: { subscriberId: s.id },
    to: s.email,
    kind: "newsletter",
    dedupeKey: `newsletter:${latest.slug}:${s.id}`,
    render: (links) => renderNewsEmail(input, links, "subscriber"),
  }));
  return { status: "done", summary: await dispatch(ctx, [...memberPlans, ...subscriberPlans], `news:${latest.slug}`) };
}

/** 지난 7일 안에 알린 새 콘텐츠를 묶어 notify_content를 켠 회원에게 보낸다. 주마다 한 사람에 한 통. */
export async function runContentDigest(
  ctx: EmailContext,
  announcements: readonly ContentAnnouncement[],
  now: Date = new Date(),
): Promise<DigestResult> {
  if (isAdQuietHour(now)) return skipped("quiet_hours");
  const fresh = announcements.filter((a) => isWithinLastDays(a.announcedOn, now, RECENT_DAYS));
  if (fresh.length === 0) return skipped("nothing_new");

  const recipients = await resolveRecipients(ctx.db, await optedInProfiles(ctx.db, "notify_content"));
  const week = kstWeekMonday(now);
  const cards = fresh.map((a) => ({
    kindLabel: ANNOUNCEMENT_KIND_LABEL[a.kind],
    title: a.title,
    meta: a.meta,
    url: `${ctx.siteUrl}${a.path}`,
  }));
  const plans: PlannedEmail[] = recipients.map((r) => ({
    owner: { userId: r.userId },
    to: r.email,
    kind: "content",
    dedupeKey: `content:${week}:${r.userId}`,
    render: (links) => renderContentEmail(cards, links),
  }));
  return { status: "done", summary: await dispatch(ctx, plans, `content:${week}`) };
}
