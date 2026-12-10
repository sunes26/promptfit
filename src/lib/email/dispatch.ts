import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmailConfig } from "./config";
import { claimDelivery, finishDelivery, type DeliveryKind, type DeliveryOwner } from "./deliveries";
import { logEmail } from "./log";
import { RESEND_BATCH_LIMIT, sendBatch, sendOne, type FetchLike, type OutgoingEmail } from "./resend";
import type { FooterLinks, RenderedEmail } from "./templates";
import { unsubscribeUrls, type UnsubscribeKind } from "./unsubscribe-token";

export interface EmailContext {
  readonly db: SupabaseClient;
  readonly config: EmailConfig;
  readonly siteUrl: string;
  readonly contactEmail: string;
  readonly fetcher?: FetchLike;
}

export interface PlannedEmail {
  readonly owner: DeliveryOwner;
  readonly to: string;
  readonly kind: DeliveryKind;
  readonly dedupeKey: string;
  readonly render: (links: FooterLinks) => RenderedEmail;
  /**
   * 수신 거부 대상을 직접 정한다. null이면 수신 거부 링크·헤더를 넣지 않는다(처리 결과 통지는 광고가 아니다).
   * 키를 아예 빼면 종류(kind)와 받는 사람에서 정한다.
   */
  readonly unsubscribe?: UnsubscribeKind | null;
}

export interface DispatchSummary {
  readonly sent: number;
  readonly dryRun: number;
  readonly failed: number;
  readonly duplicate: number;
}

const EMPTY: DispatchSummary = { sent: 0, dryRun: 0, failed: 0, duplicate: 0 };

function add(a: DispatchSummary, b: Partial<DispatchSummary>): DispatchSummary {
  return {
    sent: a.sent + (b.sent ?? 0),
    dryRun: a.dryRun + (b.dryRun ?? 0),
    failed: a.failed + (b.failed ?? 0),
    duplicate: a.duplicate + (b.duplicate ?? 0),
  };
}

function ownerId(owner: PlannedEmail["owner"]): string | null {
  if ("userId" in owner) return owner.userId;
  return "subscriberId" in owner ? owner.subscriberId : null;
}

/** 이 메일의 수신 거부 대상. 구독 확인 메일은 신청에 대한 답장이라 수신 거부 링크가 없다. */
function unsubscribeTarget(plan: PlannedEmail): { readonly id: string; readonly kind: UnsubscribeKind } | null {
  if (plan.kind === "newsletter_confirm" || plan.kind === "consent_notice") return null;
  if ("unsubscribe" in plan) {
    const id = ownerId(plan.owner);
    if (plan.unsubscribe === null || plan.unsubscribe === undefined || id === null) return null;
    return { id, kind: plan.unsubscribe };
  }
  if ("none" in plan.owner) return null;
  if ("subscriberId" in plan.owner) return { id: plan.owner.subscriberId, kind: "newsletter" };
  if (plan.kind === "newsletter" || plan.kind === "consent_reconfirm") return null;
  return { id: plan.owner.userId, kind: plan.kind };
}

/** 수신 거부 링크가 들어간 메일과 RFC 8058 원클릭 헤더를 만든다. 비회원에게는 알림 설정 링크를 넣지 않는다. */
export function buildOutgoing(ctx: EmailContext, plan: PlannedEmail): OutgoingEmail {
  const member = "userId" in plan.owner;
  const settingsUrl = member ? `${ctx.siteUrl}/me/settings` : "";
  const target = unsubscribeTarget(plan);
  const urls =
    target && ctx.config.unsubscribeSecret
      ? unsubscribeUrls(ctx.siteUrl, ctx.config.unsubscribeSecret, target.id, target.kind)
      : { page: target ? settingsUrl : "", oneClick: "" };
  const rendered = plan.render({
    unsubscribeUrl: urls.page,
    settingsUrl,
    siteUrl: ctx.siteUrl,
    contactEmail: ctx.contactEmail,
  });
  const headers: Record<string, string> = urls.oneClick
    ? { "List-Unsubscribe": `<${urls.oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
    : {};
  return { to: plan.to, subject: rendered.subject, html: rendered.html, text: rendered.text, headers };
}

interface Claimed {
  readonly id: number;
  readonly plan: PlannedEmail;
}

async function claimAll(ctx: EmailContext, plans: readonly PlannedEmail[]): Promise<{ claimed: Claimed[]; duplicate: number }> {
  const claimed: Claimed[] = [];
  let duplicate = 0;
  for (const plan of plans) {
    const id = await claimDelivery(ctx.db, { owner: plan.owner, kind: plan.kind, dedupeKey: plan.dedupeKey });
    if (id === null) duplicate += 1;
    else claimed.push({ id, plan });
  }
  return { claimed, duplicate };
}

/**
 * 메일들을 보낸다. 선점(claim)에 성공한 것만 보내고, 결과를 기록한다.
 * dry-run이면 Resend를 부르지 않고 'dry_run'으로만 남긴다. 받는 주소는 로그에 남기지 않는다.
 */
export async function dispatch(ctx: EmailContext, plans: readonly PlannedEmail[], label: string): Promise<DispatchSummary> {
  const { claimed, duplicate } = await claimAll(ctx, plans);
  let summary = add(EMPTY, { duplicate });

  if (ctx.config.mode === "dry_run") {
    for (const c of claimed) await finishDelivery(ctx.db, c.id, { status: "dry_run" });
    summary = add(summary, { dryRun: claimed.length });
    logEmail(label, summary);
    return summary;
  }

  const sender = { apiKey: ctx.config.apiKey, from: ctx.config.from };
  for (let i = 0; i < claimed.length; i += RESEND_BATCH_LIMIT) {
    const chunk = claimed.slice(i, i + RESEND_BATCH_LIMIT);
    const mails = chunk.map((c) => buildOutgoing(ctx, c.plan));
    const results =
      chunk.length === 1
        ? [await sendOne(sender, mails[0] as OutgoingEmail, chunk[0]?.plan.dedupeKey ?? "", ctx.fetcher)]
        : await sendBatch(sender, mails, `${label}:${chunk[0]?.plan.dedupeKey ?? i}`, ctx.fetcher);
    for (const [j, c] of chunk.entries()) {
      const r = results[j];
      if (r?.ok) {
        await finishDelivery(ctx.db, c.id, { status: "sent", providerMessageId: r.id });
        summary = add(summary, { sent: 1 });
      } else {
        await finishDelivery(ctx.db, c.id, { status: "failed", errorCode: r?.code ?? "unknown" });
        summary = add(summary, { failed: 1 });
      }
    }
  }
  logEmail(label, summary);
  return summary;
}
