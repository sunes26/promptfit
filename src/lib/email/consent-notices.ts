import "server-only";

import { formatKstDate, kstIsoDate } from "@/lib/date/kst";
import {
  CONSENT_CHANNEL_LABEL,
  markNoticeSent,
  recordSubscriberConsent,
  type ConsentAction,
  type ConsentChannel,
  type SubscriberConsentInput,
} from "./consent";
import { dispatch, type DispatchSummary, type EmailContext, type PlannedEmail } from "./dispatch";
import { resolveRecipients } from "./recipients";
import { renderConsentNotice, type ConsentNoticeItem } from "./templates";

/**
 * 수신 동의·거부·철회 처리 결과 통지(정보통신망법 시행령 제62조의2: 14일 안).
 *  - 회원: 트리거가 남긴 이력을 하루 한 번 사람별로 묶어 한 통씩 보낸다.
 *  - 비회원: 확인·수신 거부 직후 바로 한 통 보낸다.
 * 이력은 실제로 'sent'가 된 것만 통지 완료로 찍는다. dry-run·실패·중복은 남겨 두어, 발송이 켜지거나 다음 날 다시 시도한다.
 */

const PAGE = 500;
const PROFILE_CHUNK = 100;

interface PendingEvent {
  readonly id: number | string;
  readonly user_id: string;
  readonly channel: ConsentChannel;
  readonly action: ConsentAction;
  readonly occurred_at: string;
}

interface PrefsRow {
  readonly id: string;
  readonly notify_news: boolean | null;
  readonly notify_content: boolean | null;
}

export interface ConsentNoticeResult {
  readonly users: number;
  /** 아직 알리지 못한 비회원 동의·거부 이력 수(이번에 다시 시도한 것). */
  readonly subscribers: number;
  readonly skipped: number;
  readonly summary: DispatchSummary;
}

async function pendingMemberEvents(ctx: EmailContext): Promise<readonly PendingEvent[]> {
  const rows: PendingEvent[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await ctx.db
      .from("marketing_consent_events")
      .select("id, user_id, channel, action, occurred_at")
      .eq("audience", "member")
      .is("notice_sent_at", null)
      .neq("source", "withdraw")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`consent events query failed: ${error.code ?? "unknown"}`);
    const page = (data ?? []) as PendingEvent[];
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  return rows;
}

async function currentPrefs(ctx: EmailContext, userIds: readonly string[]): Promise<ReadonlyMap<string, PrefsRow>> {
  const out = new Map<string, PrefsRow>();
  for (let i = 0; i < userIds.length; i += PROFILE_CHUNK) {
    const { data, error } = await ctx.db
      .from("profiles")
      .select("id, notify_news, notify_content")
      .in("id", userIds.slice(i, i + PROFILE_CHUNK))
      .is("deleted_at", null);
    if (error) throw new Error(`profiles query failed: ${error.code ?? "unknown"}`);
    for (const row of (data ?? []) as PrefsRow[]) out.set(row.id, row);
  }
  return out;
}

interface PendingSubscriberEvent {
  readonly id: number | string;
  readonly subscriber_id: string;
  readonly action: ConsentAction;
  readonly occurred_at: string;
  readonly notice_email: string;
}

/** 통지를 못 한 비회원 이력. 안내용 이메일이 비워진(14일 지난) 것은 알릴 곳이 없어 건드리지 않는다. */
async function pendingSubscriberEvents(ctx: EmailContext): Promise<readonly PendingSubscriberEvent[]> {
  const rows: PendingSubscriberEvent[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await ctx.db
      .from("marketing_consent_events")
      .select("id, subscriber_id, action, occurred_at, notice_email")
      .eq("audience", "subscriber")
      .is("notice_sent_at", null)
      .not("notice_email", "is", null)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`consent events query failed: ${error.code ?? "unknown"}`);
    const page = (data ?? []) as PendingSubscriberEvent[];
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  return rows;
}

/** 아직 남아 있는 구독 행의 id. 수신 거부로 지워졌으면 빠진다. */
async function existingSubscriberIds(ctx: EmailContext, ids: readonly string[]): Promise<ReadonlySet<string>> {
  const found = new Set<string>();
  for (let i = 0; i < ids.length; i += PROFILE_CHUNK) {
    const { data, error } = await ctx.db.from("newsletter_subscribers").select("id").in("id", ids.slice(i, i + PROFILE_CHUNK));
    if (error) throw new Error(`subscribers query failed: ${error.code ?? "unknown"}`);
    for (const row of (data ?? []) as { id: string }[]) found.add(row.id);
  }
  return found;
}

function groupByUser(events: readonly PendingEvent[]): ReadonlyMap<string, readonly PendingEvent[]> {
  const groups = new Map<string, PendingEvent[]>();
  for (const event of events) groups.set(event.user_id, [...(groups.get(event.user_id) ?? []), event]);
  return groups;
}

function noticeItems(events: readonly PendingEvent[]): readonly ConsentNoticeItem[] {
  return events.map((e) => ({
    label: CONSENT_CHANNEL_LABEL[e.channel],
    action: e.action,
    date: formatKstDate(new Date(e.occurred_at)),
  }));
}

/** 이번 통지에 나온 항목마다 지금 받는 중인지 한 줄로. */
function memberResult(events: readonly PendingEvent[], prefs: PrefsRow): string {
  const channels = [...new Set(events.map((e) => e.channel))];
  return channels
    .map((ch) => {
      const on = ch === "news" ? prefs.notify_news === true : prefs.notify_content === true;
      return `${CONSENT_CHANNEL_LABEL[ch]}: ${on ? "앞으로 받아요" : "앞으로 보내지 않아요"}`;
    })
    .join(" / ");
}

function maxId(events: readonly PendingEvent[]): number {
  return events.reduce((max, e) => Math.max(max, Number(e.id)), 0);
}

/**
 * 아직 알리지 않은 회원 동의 이력을 사람별로 묶어 보낸다. 탈퇴·확인 전 계정은 알릴 곳이 없어 통지 완료로 정리한다.
 * 중복 방지 키에 한국 날짜를 넣어, 실패한 건 다음 날 크론에서 자연히 다시 시도된다.
 */
export async function runConsentNotices(ctx: EmailContext, now: Date = new Date()): Promise<ConsentNoticeResult> {
  const events = await pendingMemberEvents(ctx);
  const groups = groupByUser(events);
  const userIds = [...groups.keys()];
  const [recipients, prefs] = await Promise.all([
    resolveRecipients(ctx.db, userIds.map((id) => ({ id, nickname: null }))),
    currentPrefs(ctx, userIds),
  ]);
  const emailOf = new Map(recipients.map((r) => [r.userId, r.email]));
  const today = kstIsoDate(now);

  const unreachable: (number | string)[] = [];
  let summary: DispatchSummary = { sent: 0, dryRun: 0, failed: 0, duplicate: 0 };
  for (const [userId, userEvents] of groups) {
    const email = emailOf.get(userId);
    const pref = prefs.get(userId);
    if (!email || !pref) {
      unreachable.push(...userEvents.map((e) => e.id));
      continue;
    }
    const input = { items: noticeItems(userEvents), result: memberResult(userEvents, pref) };
    const plan: PlannedEmail = {
      owner: { userId },
      to: email,
      kind: "consent_notice",
      dedupeKey: `consent_notice:${userId}:${maxId(userEvents)}:${today}`,
      unsubscribe: null,
      render: (links) => renderConsentNotice(input, links),
    };
    const one = await dispatch(ctx, [plan], "consent_notice");
    summary = addSummary(summary, one);
    if (one.sent === 1) await markNoticeSent(ctx.db, userEvents.map((e) => e.id), now);
  }
  await markNoticeSent(ctx.db, unreachable, now);

  const retried = await retrySubscriberNotices(ctx, now);
  return { users: groups.size, subscribers: retried.count, skipped: unreachable.length, summary: addSummary(summary, retried.summary) };
}

/** 즉시 통지가 실패했거나 dry-run이던 비회원 이력을 다시 시도한다. 구독 행이 없으면 주인 없는 발송 기록으로 보낸다. */
async function retrySubscriberNotices(ctx: EmailContext, now: Date): Promise<{ count: number; summary: DispatchSummary }> {
  const pending = await pendingSubscriberEvents(ctx);
  const alive = await existingSubscriberIds(ctx, [...new Set(pending.map((e) => e.subscriber_id))]);
  let summary: DispatchSummary = { sent: 0, dryRun: 0, failed: 0, duplicate: 0 };
  for (const event of pending) {
    const owner = alive.has(event.subscriber_id) ? { subscriberId: event.subscriber_id } : { none: true as const };
    const plan = subscriberNoticePlan({ owner, eventId: event.id, email: event.notice_email, action: event.action, date: new Date(event.occurred_at), today: now });
    const one = await dispatch(ctx, [plan], "consent_notice");
    summary = addSummary(summary, one);
    if (one.sent === 1) await markNoticeSent(ctx.db, [event.id], now);
  }
  return { count: pending.length, summary };
}

interface SubscriberPlanInput {
  readonly owner: PlannedEmail["owner"];
  readonly eventId: number | string;
  readonly email: string;
  readonly action: ConsentAction;
  /** 동의·거부한 날(이력의 occurred_at). */
  readonly date: Date;
  /** 오늘(중복 방지 키의 한국 날짜). 실패한 건 다음 날 새 키로 다시 시도된다. */
  readonly today: Date;
}

function subscriberNoticePlan(input: SubscriberPlanInput): PlannedEmail {
  const item: ConsentNoticeItem = { label: CONSENT_CHANNEL_LABEL.newsletter, action: input.action, date: formatKstDate(input.date) };
  const result = `${item.label}: ${input.action === "opt_in" ? "앞으로 받아요" : "앞으로 보내지 않아요"}`;
  return {
    owner: input.owner,
    to: input.email,
    kind: "consent_notice",
    dedupeKey: `consent_notice:sub:${input.eventId}:${kstIsoDate(input.today)}`,
    unsubscribe: null,
    render: (links) => renderConsentNotice({ items: [item], result }, links),
  };
}

function addSummary(a: DispatchSummary, b: DispatchSummary): DispatchSummary {
  return { sent: a.sent + b.sent, dryRun: a.dryRun + b.dryRun, failed: a.failed + b.failed, duplicate: a.duplicate + b.duplicate };
}

/**
 * 비회원 구독자의 동의(확인)·거부(수신 거부) 직후 이력을 남기고 바로 알린다.
 * 수신 거부는 구독 행을 지우기 전에 불러야 한다(받는 주소가 거기 있다). 발송이 실제로 이뤄졌을 때만 통지 완료로 찍는다.
 */
export async function sendSubscriberConsentNotice(ctx: EmailContext, input: SubscriberConsentInput): Promise<DispatchSummary> {
  const eventId = await recordSubscriberConsent(ctx.db, input);
  const plan = subscriberNoticePlan({
    owner: { subscriberId: input.subscriberId },
    eventId,
    email: input.email,
    action: input.action,
    date: input.now,
    today: input.now,
  });
  const summary = await dispatch(ctx, [plan], "consent_notice");
  if (summary.sent === 1) await markNoticeSent(ctx.db, [eventId], input.now);
  return summary;
}
