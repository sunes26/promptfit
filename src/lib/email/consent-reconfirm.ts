import "server-only";

import { formatKstDate, kstIsoDate } from "@/lib/date/kst";
import { reconfirmDeadlineIfDue } from "./consent-cycle";
import { CONSENT_CHANNEL_LABEL, type ConsentChannel } from "./consent";
import { dispatch, type DispatchSummary, type EmailContext, type PlannedEmail } from "./dispatch";
import { resolveRecipients } from "./recipients";
import { confirmedSubscribersWithDate } from "./subscribers";
import { renderConsentReconfirm, type ConsentReconfirmItem } from "./templates";

/**
 * 동의일부터 2년마다 하는 수신 동의 확인 안내(정보통신망법 시행령 제62조의3).
 * 응답이 없어도 동의를 거두지 않는다: 안내 메일에 유지(아무것도 안 함)·철회(수신 거부 링크, 회원은 알림 설정) 방법을 적는다.
 * 마감 30일 전부터 매일 후보를 보되, 마감일을 넣은 중복 방지 키 덕에 주기마다 한 통만 나간다.
 */

const PAGE = 500;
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
  const deadline = reconfirmDeadlineIfDue(agreed, now);
  if (!deadline) return null;
  return {
    channel,
    deadline: kstIsoDate(deadline),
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

export async function planMemberReconfirms(ctx: EmailContext, now: Date): Promise<readonly PlannedEmail[]> {
  const dueByUser = new Map<string, readonly DueItem[]>();
  for (const row of await allMembers(ctx)) {
    const due = memberDue(row, now);
    if (due.length > 0) dueByUser.set(row.id, due);
  }
  const recipients = await resolveRecipients(ctx.db, [...dueByUser.keys()].map((id) => ({ id, nickname: null })));
  return recipients.map((r): PlannedEmail => {
    const due = dueByUser.get(r.userId) ?? [];
    const items = due.map((d) => d.item);
    return {
      owner: { userId: r.userId },
      to: r.email,
      kind: "consent_reconfirm",
      dedupeKey: `consent_reconfirm:member:${r.userId}:${keyOf(due)}`,
      // 수신 거부 링크는 첫 항목 하나만 끈다. 나머지는 알림 설정 링크(푸터)로 고르게 한다.
      unsubscribe: due[0]?.channel === "content" ? "content" : "news",
      render: (links) => renderConsentReconfirm({ items, audience: "member" }, links),
    };
  });
}

export async function planSubscriberReconfirms(ctx: EmailContext, now: Date): Promise<readonly PlannedEmail[]> {
  const plans: PlannedEmail[] = [];
  for (const s of await confirmedSubscribersWithDate(ctx.db)) {
    const due = dueItem("newsletter", s.confirmedAt, now);
    if (!due) continue;
    plans.push({
      owner: { subscriberId: s.id },
      to: s.email,
      kind: "consent_reconfirm",
      dedupeKey: `consent_reconfirm:sub:${s.id}:${due.deadline}`,
      render: (links) => renderConsentReconfirm({ items: [due.item], audience: "subscriber" }, links),
    });
  }
  return plans;
}

/** 마감이 30일 안으로 다가온 동의(회원·구독자)에 확인 안내를 보낸다. */
export async function runConsentReconfirm(ctx: EmailContext, now: Date = new Date()): Promise<DispatchSummary> {
  const plans = [...(await planMemberReconfirms(ctx, now)), ...(await planSubscriberReconfirms(ctx, now))];
  return dispatch(ctx, plans, "consent_reconfirm");
}
