import "server-only";

import { formatKstDate, kstIsoDate } from "@/lib/date/kst";
import { reconfirmDue } from "./consent-cycle";
import { CONSENT_CHANNEL_LABEL, type ConsentChannel } from "./consent";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dispatch, type DispatchSummary, type EmailContext, type PlannedEmail } from "./dispatch";
import { resolveRecipients } from "./recipients";
import { confirmedSubscribersWithDate } from "./subscribers";
import { renderConsentReconfirm, type ConsentReconfirmItem } from "./templates";

/**
 * 동의일부터 2년마다 하는 수신 동의 확인 안내(정보통신망법 시행령 제62조의3).
 * 응답이 없어도 동의를 거두지 않는다: 안내 메일에 유지(아무것도 안 함)·철회(수신 거부 링크, 회원은 알림 설정) 방법을 적는다.
 * 마감 30일 전부터(발송이 꺼져 있어 마감이 지났어도 180일 안이면 뒤늦게) 매일 후보를 보고,
 * 그 주기에 실제로 'sent'된 기록이 없을 때만 보낸다. dry-run·실패는 완료가 아니라 다음 날 다시 시도한다.
 */

const PAGE = 500;
const SENT_LOOKBACK_DAYS = 400;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_SUFFIX = /:\d{4}-\d{2}-\d{2}$/;
const MEMBER_CHANNELS = [
  { channel: "news", column: "notify_news", agreedColumn: "notify_news_agreed_at" },
  { channel: "content", column: "notify_content", agreedColumn: "notify_content_agreed_at" },
] as const;

interface DueItem {
  readonly channel: ConsentChannel;
  readonly deadline: string;
  readonly item: ConsentReconfirmItem;
}

interface MemberRow {
  readonly id: string;
  readonly notify_news: boolean | null;
  readonly notify_content: boolean | null;
  readonly notify_news_agreed_at: string | null;
  readonly notify_content_agreed_at: string | null;
}

function dueItem(channel: ConsentChannel, agreedAt: string | null, now: Date): DueItem | null {
  if (!agreedAt) return null;
  const agreed = new Date(agreedAt);
  const due = reconfirmDue(agreed, now);
  if (!due) return null;
  return {
    channel,
    deadline: kstIsoDate(due.deadline),
    item: { label: CONSENT_CHANNEL_LABEL[channel], agreedDate: formatKstDate(agreed) },
  };
}

async function allMembers(ctx: EmailContext): Promise<readonly MemberRow[]> {
  const rows: MemberRow[] = [];
  for (const { column } of MEMBER_CHANNELS) {
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await ctx.db
        .from("profiles")
        .select("id, notify_news, notify_content, notify_news_agreed_at, notify_content_agreed_at")
        .eq(column, true)
        .is("deleted_at", null)
        .order("id")
        .range(from, from + PAGE - 1);
      if (error) throw new Error(`profiles query failed: ${error.code ?? "unknown"}`);
      const page = (data ?? []) as MemberRow[];
      rows.push(...page.filter((p) => !rows.some((r) => r.id === p.id)));
      if (page.length < PAGE) break;
    }
  }
  return rows;
}

function memberDue(row: MemberRow, now: Date): readonly DueItem[] {
  return [
    row.notify_news ? dueItem("news", row.notify_news_agreed_at, now) : null,
    row.notify_content ? dueItem("content", row.notify_content_agreed_at, now) : null,
  ].filter((d): d is DueItem => d !== null);
}

function keyOf(due: readonly DueItem[]): string {
  return due.map((d) => `${d.channel}-${d.deadline}`).join("_");
}

/**
 * 이미 'sent'로 끝난 주기 키(발송일을 뗀 중복 방지 키). dry-run·실패는 완료가 아니라서 다음 날 다시 시도된다.
 * 발송 기록은 1년 보관이라 400일 전까지만 본다.
 */
export async function sentCycleKeys(db: SupabaseClient, now: Date): Promise<ReadonlySet<string>> {
  const since = new Date(now.getTime() - SENT_LOOKBACK_DAYS * DAY_MS).toISOString();
  const keys = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("notification_deliveries")
      .select("dedupe_key")
      .eq("kind", "consent_reconfirm")
      .eq("status", "sent")
      .gte("created_at", since)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`deliveries query failed: ${error.code ?? "unknown"}`);
    const page = (data ?? []) as { dedupe_key: string }[];
    for (const row of page) keys.add(row.dedupe_key.replace(DATE_SUFFIX, ""));
    if (page.length < PAGE) break;
  }
  return keys;
}

export async function planMemberReconfirms(ctx: EmailContext, now: Date, sent: ReadonlySet<string>): Promise<readonly PlannedEmail[]> {
  const dueByUser = new Map<string, readonly DueItem[]>();
  for (const row of await allMembers(ctx)) {
    const due = memberDue(row, now);
    if (due.length > 0) dueByUser.set(row.id, due);
  }
  const recipients = await resolveRecipients(ctx.db, [...dueByUser.keys()].map((id) => ({ id, nickname: null })));
  const today = kstIsoDate(now);
  const planned: PlannedEmail[] = [];
  for (const r of recipients) {
    const due = dueByUser.get(r.userId) ?? [];
    const cycleKey = `consent_reconfirm:member:${r.userId}:${keyOf(due)}`;
    if (sent.has(cycleKey)) continue;
    const items = due.map((d) => d.item);
    planned.push({
      owner: { userId: r.userId },
      to: r.email,
      kind: "consent_reconfirm",
      dedupeKey: `${cycleKey}:${today}`,
      // 수신 거부 링크는 첫 항목 하나만 끈다. 나머지는 알림 설정 링크(푸터)로 고르게 한다.
      unsubscribe: due[0]?.channel === "content" ? "content" : "news",
      render: (links) => renderConsentReconfirm({ items, audience: "member" }, links),
    });
  }
  return planned;
}

export async function planSubscriberReconfirms(ctx: EmailContext, now: Date, sent: ReadonlySet<string>): Promise<readonly PlannedEmail[]> {
  const plans: PlannedEmail[] = [];
  const today = kstIsoDate(now);
  for (const s of await confirmedSubscribersWithDate(ctx.db)) {
    const due = dueItem("newsletter", s.confirmedAt, now);
    if (!due) continue;
    const cycleKey = `consent_reconfirm:sub:${s.id}:${due.deadline}`;
    if (sent.has(cycleKey)) continue;
    plans.push({
      owner: { subscriberId: s.id },
      to: s.email,
      kind: "consent_reconfirm",
      dedupeKey: `${cycleKey}:${today}`,
      render: (links) => renderConsentReconfirm({ items: [due.item], audience: "subscriber" }, links),
    });
  }
  return plans;
}

/** 마감이 30일 안으로 다가온 동의(회원·구독자)에 확인 안내를 보낸다. */
export async function runConsentReconfirm(ctx: EmailContext, now: Date = new Date()): Promise<DispatchSummary> {
  const sent = await sentCycleKeys(ctx.db, now);
  const plans = [...(await planMemberReconfirms(ctx, now, sent)), ...(await planSubscriberReconfirms(ctx, now, sent))];
  return dispatch(ctx, plans, "consent_reconfirm");
}
