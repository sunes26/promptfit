import {
  MAIL_COLORS,
  escapeHtml,
  excerpt,
  mailButton,
  mailLayout,
  mailText,
  textFooter,
  type FooterInput,
} from "./layout";

/**
 * 알림 메일 3종. 광고성(뉴스·새 콘텐츠)은 제목 맨 앞에 "(광고)"를 붙인다(정보통신망법 제50조 제4항).
 * 댓글 알림은 회원이 쓴 글에 대한 서비스 안내라 광고 표기를 하지 않는다.
 */

export interface RenderedEmail {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

export type FooterLinks = Omit<FooterInput, "reason">;

const AD_PREFIX = "(광고) ";
const AD_TIME_NOTE = "밤 9시~아침 8시에는 보내지 않아요.";
const COMMENT_PREVIEW_MAX = 120;
const TITLE_IN_SUBJECT_MAX = 40;

export interface CommentEmailInput {
  readonly postTitle: string;
  readonly commenterNickname: string;
  readonly commentBody: string;
  readonly commentedAtLabel: string;
  readonly postUrl: string;
  /** 답글이면 "내 댓글에", 아니면 "내 글에". */
  readonly isReply: boolean;
}

export function renderCommentEmail(input: CommentEmailInput, links: FooterLinks): RenderedEmail {
  const title = excerpt(input.postTitle, TITLE_IN_SUBJECT_MAX);
  const subject = input.isReply
    ? `[프롬핏] '${title}'의 내 댓글에 답글이 달렸어요`
    : `[프롬핏] '${title}'에 새 댓글이 달렸어요`;
  const preview = excerpt(input.commentBody, COMMENT_PREVIEW_MAX);
  const lead = input.isReply
    ? `${input.commenterNickname} 님이 글 「${input.postTitle}」의 회원님 댓글에 답글을 남겼어요.`
    : `${input.commenterNickname} 님이 회원님의 글 「${input.postTitle}」에 댓글을 남겼어요.`;
  const footer: FooterInput = { ...links, reason: "이 메일은 알림 설정에서 '내 글에 댓글이 달리면'을 켠 회원에게 보냈어요." };
  const quote = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px;"><tr><td style="padding:14px 16px;background:${MAIL_COLORS.surface};border-left:3px solid ${MAIL_COLORS.accent};border-radius:8px;">${mailText(`${input.commenterNickname} · ${input.commentedAtLabel}`, "label")}<p style="margin:0;font-size:14px;line-height:1.65;color:${MAIL_COLORS.textPrimary};">${escapeHtml(preview)}</p></td></tr></table>`;
  const bodyHtml = [
    mailText(input.isReply ? "새 답글이 달렸어요" : "새 댓글이 달렸어요", "h2"),
    mailText(lead, "body"),
    quote,
    mailButton(input.postUrl, "댓글 보러 가기"),
    `<div style="height:16px"></div>`,
    mailText("같은 글에 1시간 안에 달린 댓글은 한 번만 알려 드려요.", "caption"),
  ].join("");
  const text = [lead, "", `"${preview}"`, "", `댓글 보러 가기: ${input.postUrl}`, textFooter(footer)].join("\n");
  return { subject, html: mailLayout({ preheader: preview, bodyHtml, footer }), text };
}

export interface NewsEmailItem {
  readonly title: string;
  readonly summary: string;
}

export interface NewsEmailInput {
  readonly weekLabel: string;
  readonly title: string;
  readonly description: string;
  readonly items: readonly NewsEmailItem[];
  readonly weekUrl: string;
}

export function renderNewsEmail(input: NewsEmailInput, links: FooterLinks): RenderedEmail {
  const subject = `${AD_PREFIX}[프롬핏] ${excerpt(input.title, TITLE_IN_SUBJECT_MAX)} · ${input.weekLabel}`;
  const footer: FooterInput = {
    ...links,
    reason: `(광고) 이 메일은 알림 설정에서 '뉴스 브리핑 메일'을 켠 회원에게 보냈어요. ${AD_TIME_NOTE}`,
  };
  const rows = input.items
    .map(
      (item, i) =>
        `<tr><td valign="top" style="padding:14px 14px 14px 0;border-top:1px solid ${MAIL_COLORS.border};font-size:14px;font-weight:700;color:${MAIL_COLORS.accent};width:24px;">${String(i + 1).padStart(2, "0")}</td><td style="padding:14px 0;border-top:1px solid ${MAIL_COLORS.border};"><p style="margin:0 0 4px;font-size:14px;line-height:1.6;font-weight:700;color:${MAIL_COLORS.textPrimary};">${escapeHtml(item.title)}</p><p style="margin:0;font-size:14px;line-height:1.6;color:${MAIL_COLORS.textSecondary};">${escapeHtml(item.summary)}</p></td></tr>`,
    )
    .join("");
  const tag = `<p style="margin:0 0 16px;"><span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${MAIL_COLORS.accentWeak};font-size:12px;font-weight:700;color:${MAIL_COLORS.accent};">뉴스 브리핑 · ${escapeHtml(input.weekLabel)}</span></p>`;
  const bodyHtml = [
    tag,
    mailText(input.title, "h1"),
    mailText(input.description, "body"),
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">${rows}</table>`,
    mailButton(input.weekUrl, "이번 주 브리핑 전체 보기"),
  ].join("");
  const text = [
    `${input.title} (${input.weekLabel})`,
    input.description,
    "",
    ...input.items.map((item, i) => `${i + 1}. ${item.title}\n   ${item.summary}`),
    "",
    `전체 보기: ${input.weekUrl}`,
    textFooter(footer),
  ].join("\n");
  return { subject, html: mailLayout({ preheader: input.description, bodyHtml, footer }), text };
}

export interface ContentEmailItem {
  readonly kindLabel: string;
  readonly title: string;
  readonly meta: string;
  readonly url: string;
}

export function renderContentEmail(items: readonly ContentEmailItem[], links: FooterLinks): RenderedEmail {
  const first = items[0];
  if (!first) throw new Error("no content items");
  const subject =
    items.length === 1
      ? `${AD_PREFIX}[프롬핏] 새 ${first.kindLabel}가 올라왔어요: ${excerpt(first.title, TITLE_IN_SUBJECT_MAX)}`
      : `${AD_PREFIX}[프롬핏] 새 강의·가이드 ${items.length}개가 올라왔어요`;
  const footer: FooterInput = {
    ...links,
    reason: `(광고) 이 메일은 알림 설정에서 '새 코스·가이드 알림'을 켠 회원에게 보냈어요. ${AD_TIME_NOTE}`,
  };
  const cards = items
    .map(
      (item) =>
        `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 12px;border:1px solid ${MAIL_COLORS.border};border-radius:10px;"><tr><td style="padding:16px 18px;"><p style="margin:0 0 6px;"><span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${MAIL_COLORS.tealWeak};font-size:12px;font-weight:700;color:${MAIL_COLORS.teal};">${escapeHtml(item.kindLabel)}</span></p><p style="margin:0 0 4px;font-size:16px;line-height:1.5;font-weight:700;"><a href="${escapeHtml(item.url)}" style="color:${MAIL_COLORS.textPrimary};text-decoration:none;">${escapeHtml(item.title)}</a></p><p style="margin:0;font-size:12px;line-height:1.6;color:${MAIL_COLORS.textTertiary};">${escapeHtml(item.meta)}</p></td></tr></table>`,
    )
    .join("");
  const bodyHtml = [
    mailText("새로 올라온 강의·가이드", "h2"),
    mailText("지난주에 새로 올라온 콘텐츠예요.", "body"),
    cards,
    `<div style="height:12px"></div>`,
    mailButton(first.url, items.length === 1 ? `${first.kindLabel} 보러 가기` : "첫 번째부터 보러 가기"),
  ].join("");
  const text = [
    "새로 올라온 강의·가이드",
    "",
    ...items.map((item) => `[${item.kindLabel}] ${item.title} (${item.meta})\n${item.url}`),
    textFooter(footer),
  ].join("\n");
  return { subject, html: mailLayout({ preheader: first.title, bodyHtml, footer }), text };
}
