import { describe, expect, it } from "vitest";
import { readEmailConfig } from "./config";
import { escapeHtml, excerpt } from "./layout";
import { isAdQuietHour, isWithinLastDays, kstDate, kstWeekMonday } from "./schedule";
import { renderCommentEmail, renderContentEmail, renderNewsEmail, type FooterLinks } from "./templates";
import { signUnsubscribe, unsubscribeUrls, verifyUnsubscribe } from "./unsubscribe-token";

const SECRET = "x".repeat(40);
const USER = "0f8fad5b-d9cb-469f-a165-70867728950e";
const LINKS: FooterLinks = {
  unsubscribeUrl: "https://promptfit.dev/unsubscribe?u=1&k=news&s=abc",
  settingsUrl: "https://promptfit.dev/me/settings",
  siteUrl: "https://promptfit.dev",
  contactEmail: "help@example.com",
};

describe("readEmailConfig", () => {
  const full = {
    EMAIL_SENDING_ENABLED: "true",
    RESEND_API_KEY: "re_test_1234567890",
    EMAIL_FROM: "프롬핏 <noreply@mail.promptfit.dev>",
    EMAIL_UNSUBSCRIBE_SECRET: SECRET,
  };

  it("sends only when every value is present and the switch is on", () => {
    expect(readEmailConfig(full).mode).toBe("send");
  });

  it.each([
    ["switch off", { ...full, EMAIL_SENDING_ENABLED: "false" }],
    ["switch missing", { ...full, EMAIL_SENDING_ENABLED: undefined }],
    ["no api key", { ...full, RESEND_API_KEY: "" }],
    ["bad api key", { ...full, RESEND_API_KEY: "sk_wrong" }],
    ["no from", { ...full, EMAIL_FROM: "" }],
    ["header injection in from", { ...full, EMAIL_FROM: "a\r\nBcc: x@y.z <a@b.c>" }],
    ["short secret", { ...full, EMAIL_UNSUBSCRIBE_SECRET: "short" }],
  ])("falls back to dry-run: %s", (_name, env) => {
    expect(readEmailConfig(env).mode).toBe("dry_run");
  });

  it("is dry-run with an empty environment", () => {
    expect(readEmailConfig({}).mode).toBe("dry_run");
  });
});

describe("unsubscribe token", () => {
  it("round-trips a valid signature", () => {
    const s = signUnsubscribe(SECRET, USER, "news");
    expect(verifyUnsubscribe(SECRET, { u: USER, k: "news", s })).toEqual({ userId: USER, kind: "news" });
  });

  it("rejects a signature for another kind, user or secret", () => {
    const s = signUnsubscribe(SECRET, USER, "news");
    expect(verifyUnsubscribe(SECRET, { u: USER, k: "comment", s })).toBeNull();
    expect(verifyUnsubscribe(SECRET, { u: "1f8fad5b-d9cb-469f-a165-70867728950e", k: "news", s })).toBeNull();
    expect(verifyUnsubscribe("y".repeat(40), { u: USER, k: "news", s })).toBeNull();
  });

  it("rejects malformed input", () => {
    expect(verifyUnsubscribe(SECRET, { u: "not-a-uuid", k: "news", s: "a".repeat(32) })).toBeNull();
    expect(verifyUnsubscribe(SECRET, { u: USER, k: "ads", s: "a".repeat(32) })).toBeNull();
    expect(verifyUnsubscribe(SECRET, { u: USER, k: "news", s: "short" })).toBeNull();
    expect(verifyUnsubscribe("", { u: USER, k: "news", s: "a".repeat(32) })).toBeNull();
  });

  it("builds a page link and a one-click API link with the same signature", () => {
    const urls = unsubscribeUrls("https://promptfit.dev", SECRET, USER, "content");
    expect(urls.page.startsWith("https://promptfit.dev/unsubscribe?")).toBe(true);
    expect(urls.oneClick.startsWith("https://promptfit.dev/api/unsubscribe?")).toBe(true);
    expect(new URL(urls.page).searchParams.get("s")).toBe(new URL(urls.oneClick).searchParams.get("s"));
  });
});

describe("schedule", () => {
  it("treats 21:00–07:59 KST as quiet hours for ad mail", () => {
    expect(isAdQuietHour(new Date("2026-12-14T00:00:00Z"))).toBe(false); // 09:00 KST
    expect(isAdQuietHour(new Date("2026-12-14T12:00:00Z"))).toBe(true); // 21:00 KST
    expect(isAdQuietHour(new Date("2026-12-13T22:59:00Z"))).toBe(true); // 07:59 KST
    expect(isAdQuietHour(new Date("2026-12-13T23:00:00Z"))).toBe(false); // 08:00 KST
  });

  it("uses Korean dates", () => {
    expect(kstDate(new Date("2026-12-13T15:30:00Z"))).toBe("2026-12-14");
    expect(kstWeekMonday(new Date("2026-12-17T03:00:00Z"))).toBe("2026-12-14");
    expect(kstWeekMonday(new Date("2026-12-14T00:00:00Z"))).toBe("2026-12-14");
  });

  it("checks the last N days including today, never the future", () => {
    const now = new Date("2026-12-14T00:00:00Z");
    expect(isWithinLastDays("2026-12-14", now, 7)).toBe(true);
    expect(isWithinLastDays("2026-12-08", now, 7)).toBe(true);
    expect(isWithinLastDays("2026-12-07", now, 7)).toBe(false);
    expect(isWithinLastDays("2026-12-15", now, 7)).toBe(false);
    expect(isWithinLastDays("garbage", now, 7)).toBe(false);
  });
});

describe("templates", () => {
  it("escapes HTML and shortens previews", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
    expect(excerpt("a  b\n c", 10)).toBe("a b c");
    expect(excerpt("가".repeat(130), 120)).toHaveLength(121);
  });

  it("comment mail is not marked as an ad and escapes user text", () => {
    const mail = renderCommentEmail(
      {
        postTitle: "<script>alert(1)</script>",
        commenterNickname: "닉<b>",
        commentBody: "본문 <img src=x onerror=1>",
        commentedAtLabel: "12월 10일 오후 3:12",
        postUrl: "https://promptfit.dev/board/1",
        isReply: false,
      },
      LINKS,
    );
    expect(mail.subject.startsWith("(광고)")).toBe(false);
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).not.toContain("<img src=x");
    expect(mail.html).toContain(LINKS.unsubscribeUrl.replace(/&/g, "&amp;"));
    expect(mail.text).toContain(LINKS.unsubscribeUrl);
  });

  it("news and content mails start with (광고) and carry the unsubscribe link and sender contact", () => {
    const news = renderNewsEmail(
      { weekLabel: "12월 2주차", title: "이번 주 AI 소식", description: "요약", items: [{ title: "a", summary: "b" }], weekUrl: "https://promptfit.dev/news/x" },
      LINKS,
    );
    const content = renderContentEmail([{ kindLabel: "코스", title: "새 코스", meta: "5개 레슨", url: "https://promptfit.dev/courses/x" }], LINKS);
    for (const mail of [news, content]) {
      expect(mail.subject.startsWith("(광고) ")).toBe(true);
      expect(mail.html).toContain("수신 거부");
      expect(mail.html).toContain("help@example.com");
      expect(mail.text).toContain(LINKS.unsubscribeUrl);
      expect(mail.html).toContain("(광고) 이 메일은");
    }
  });
});
