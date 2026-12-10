import "server-only";

import { createHash } from "node:crypto";
import type { EmailConfig } from "./config";
import { dispatch, type DispatchSummary, type EmailContext } from "./dispatch";
import { CONFIRM_TTL_DAYS } from "./subscribers";
import { renderConfirmEmail } from "./templates";

/**
 * 비회원 구독 흐름에서 쓰는 것들.
 * 구독 칸은 실제로 메일을 보낼 수 있을 때만 연다: 보내지 않을 주소를 모으지 않기 위해서다.
 * 로컬에서 dry-run으로 흐름을 시험할 때만 NEWSLETTER_SIGNUP_PREVIEW=true 로 연다.
 */

export interface NewsletterEnv {
  readonly NEWSLETTER_SIGNUP_PREVIEW?: string;
}

export function isNewsletterSignupOpen(config: EmailConfig, env: NewsletterEnv): boolean {
  return config.mode === "send" || env.NEWSLETTER_SIGNUP_PREVIEW === "true";
}

export function currentNewsletterEnv(): NewsletterEnv {
  return { NEWSLETTER_SIGNUP_PREVIEW: process.env.NEWSLETTER_SIGNUP_PREVIEW };
}

export const CONFIRM_PATH = "/newsletter/confirm";

export function confirmUrl(siteUrl: string, token: string): string {
  return `${siteUrl}${CONFIRM_PATH}?t=${encodeURIComponent(token)}`;
}

/**
 * 구독 확인 메일 한 통. 토큰마다 dedupe 키가 달라 다시 신청하면 새로 보낸다(요청 제한은 라우트가 맡는다).
 * dry-run이면 notification_deliveries에 'dry_run'으로만 남는다. 로컬 개발 서버에서만 링크를 서버 로그에 찍어
 * 실제 메일 없이 확인 단계를 시험할 수 있게 한다(운영·테스트에서는 찍지 않는다).
 */
export async function sendConfirmEmail(
  ctx: EmailContext,
  input: { readonly subscriberId: string; readonly email: string; readonly token: string },
): Promise<DispatchSummary> {
  const url = confirmUrl(ctx.siteUrl, input.token);
  const tokenKey = createHash("sha256").update(input.token).digest("hex").slice(0, 16);
  const summary = await dispatch(
    ctx,
    [
      {
        owner: { subscriberId: input.subscriberId },
        to: input.email,
        kind: "newsletter_confirm",
        dedupeKey: `newsletter_confirm:${input.subscriberId}:${tokenKey}`,
        render: (links) => renderConfirmEmail({ confirmUrl: url, expiresInDays: CONFIRM_TTL_DAYS }, links),
      },
    ],
    "newsletter_confirm",
  );
  if (ctx.config.mode === "dry_run" && process.env.NODE_ENV === "development") {
    console.info(`[email] newsletter_confirm dry-run link (dev only): ${url}`);
  }
  return summary;
}
