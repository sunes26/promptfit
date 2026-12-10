/**
 * 메일 공통 틀(Figma '알림 메일 · 시안' 152:546의 Mail/Header·Mail/Button·Mail/Footer).
 * 메일 앱은 CSS 지원이 제각각이라 표(table)와 인라인 스타일만 쓴다.
 */

export const MAIL_COLORS = {
  page: "#ffffff",
  surface: "#f4f6fa",
  border: "#e8ecf4",
  textPrimary: "#16203a",
  textSecondary: "#5b6478",
  textTertiary: "#656e82",
  accent: "#2f6bf2",
  accentWeak: "#eef3ff",
  teal: "#097668",
  tealWeak: "#e1f5f2",
} as const;

const FONT = "'Pretendard','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** 한 줄로 접고 길면 자른다(본문 미리보기용). */
export function excerpt(value: string, max: number): string {
  const flat = value.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max).trimEnd()}…` : flat;
}

export function mailButton(href: string, label: string): string {
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td style="border-radius:8px;background:${MAIL_COLORS.accent};"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 20px;font-family:${FONT};font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(label)}</a></td></tr></table>`;
}

export function mailText(text: string, style: "h1" | "h2" | "h3" | "body" | "caption" | "label"): string {
  const s = {
    h1: `font-size:28px;line-height:1.35;font-weight:700;color:${MAIL_COLORS.textPrimary}`,
    h2: `font-size:20px;line-height:1.4;font-weight:700;color:${MAIL_COLORS.textPrimary}`,
    h3: `font-size:16px;line-height:1.5;font-weight:700;color:${MAIL_COLORS.textPrimary}`,
    body: `font-size:14px;line-height:1.65;color:${MAIL_COLORS.textSecondary}`,
    caption: `font-size:12px;line-height:1.6;color:${MAIL_COLORS.textTertiary}`,
    label: `font-size:12px;line-height:1.5;font-weight:700;color:${MAIL_COLORS.textTertiary}`,
  }[style];
  return `<p style="margin:0 0 16px;font-family:${FONT};${s}">${escapeHtml(text)}</p>`;
}

export interface FooterInput {
  /** 왜 이 메일을 받았는지(광고성이면 앞에 (광고)). */
  readonly reason: string;
  /** 빈 문자열이면 수신 거부 줄을 넣지 않는다(구독 확인 메일처럼 신청에 대한 답장). */
  readonly unsubscribeUrl: string;
  /** 빈 문자열이면 알림 설정 링크를 넣지 않는다(비회원 구독자). */
  readonly settingsUrl: string;
  readonly siteUrl: string;
  readonly contactEmail: string;
}

function optOutLine(input: FooterInput, p: string, link: string): string {
  const settings = input.settingsUrl
    ? `<a href="${escapeHtml(input.settingsUrl)}" style="${link}">알림 설정 바꾸기</a>`
    : "";
  if (!input.unsubscribeUrl) return settings ? `<p style="${p}">${settings}</p>` : "";
  const unsubscribe = `더 받고 싶지 않으면 <a href="${escapeHtml(input.unsubscribeUrl)}" style="${link}">수신 거부</a>를 눌러 주세요. 바로 해제돼요.`;
  return `<p style="${p}">${unsubscribe}${settings ? ` · ${settings}` : ""}</p>`;
}

function footer(input: FooterInput): string {
  const p = `margin:0 0 6px;font-family:${FONT};font-size:12px;line-height:1.6;color:${MAIL_COLORS.textSecondary};`;
  const link = `color:${MAIL_COLORS.accent};text-decoration:underline;`;
  const host = input.siteUrl.replace(/^https?:\/\//, "");
  return `<tr><td style="padding:24px 32px 32px;border-top:1px solid ${MAIL_COLORS.border};">
<p style="${p}">${escapeHtml(input.reason)}</p>
${optOutLine(input, p, link)}
<p style="${p}color:${MAIL_COLORS.textTertiary};">프롬핏 · ${escapeHtml(host)}${input.contactEmail ? ` · 문의 ${escapeHtml(input.contactEmail)}` : ""}</p>
</td></tr>`;
}

/** 본문 HTML(이미 이스케이프된 조각)을 공통 틀에 넣는다. */
export function mailLayout(input: { readonly preheader: string; readonly bodyHtml: string; readonly footer: FooterInput }): string {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>프롬핏</title></head>
<body style="margin:0;padding:0;background:${MAIL_COLORS.surface};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(input.preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${MAIL_COLORS.surface};"><tr><td align="center" style="padding:40px 12px;">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background:${MAIL_COLORS.page};border-radius:12px;">
<tr><td style="padding:24px 32px;border-bottom:1px solid ${MAIL_COLORS.border};font-family:${FONT};font-size:16px;font-weight:700;color:${MAIL_COLORS.textPrimary};"><span style="display:inline-block;width:24px;height:24px;border-radius:6px;background:${MAIL_COLORS.accent};vertical-align:middle;margin-right:8px;"></span><span style="vertical-align:middle;">프롬핏</span></td></tr>
<tr><td style="padding:32px 32px 20px;">${input.bodyHtml}</td></tr>
${footer(input.footer)}
</table></td></tr></table></body></html>`;
}

export function textFooter(input: FooterInput): string {
  return [
    "",
    "—",
    input.reason,
    ...(input.unsubscribeUrl ? [`수신 거부: ${input.unsubscribeUrl}`] : []),
    ...(input.settingsUrl ? [`알림 설정: ${input.settingsUrl}`] : []),
    `프롬핏 ${input.siteUrl}${input.contactEmail ? ` · 문의 ${input.contactEmail}` : ""}`,
  ].join("\n");
}
