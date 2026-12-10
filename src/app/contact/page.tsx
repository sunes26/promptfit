import type { Metadata } from "next";
import { CONTACT_CLOSED, ClosedNotice } from "@/components/site/ClosedNotice";
import { getSiteSettings } from "@/lib/site-settings-server";
import Link from "next/link";
import { ArrowUpRight, ChevronRight, Mail, MessageSquare } from "lucide-react";
import { ContactForm } from "@/components/contact/ContactForm";
import { Container } from "@/components/layout/Container";
import { SITE } from "@/lib/site";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "문의하기";
const DESCRIPTION = "프롬핏에 궁금한 점, 틀린 정보, 새 강의 요청, 제휴, 개인정보 요청을 보내는 방법이에요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  ...pageOpenGraph({ path: "/contact", title: TITLE, description: DESCRIPTION }),
};

interface Topic {
  title: string;
  text: string;
  /** 메일 제목 앞머리 */
  subject: string;
}

const TOPICS: readonly Topic[] = [
  {
    title: "사용하다 막혔어요",
    text: "강의를 따라 하다 안 되는 곳, 사이트 오류를 알려 주세요. 어느 화면인지 주소를 함께 보내 주면 빨라요.",
    subject: "[문의]",
  },
  { title: "제휴·광고", text: "강의 협업, 콘텐츠 제휴, 광고 문의예요.", subject: "[제휴]" },
  {
    title: "개인정보 요청",
    text: "내 정보를 보거나 고치거나 지워 달라는 요청이에요. 가입한 이메일로 보내 주세요.",
    subject: "[개인정보]",
  },
];

const SHORTCUTS: readonly { href: string; title: string; text: string }[] = [
  {
    href: "/guides",
    title: "가이드 내용이 틀렸어요",
    text: "가이드 글 아래 '정보가 틀렸어요' 버튼으로 보내면 그 글에 바로 연결돼요.",
  },
  {
    href: "/courses#course-request",
    title: "이런 강의가 있으면 좋겠어요",
    text: "학습 코스 화면 아래에서 로그인 없이 요청을 남길 수 있어요.",
  },
];

function mailto(email: string, subject: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(`${subject} `)}`;
}

export default async function ContactPage() {
  const { features } = await getSiteSettings();
  const email = SITE.contactEmail;
  return (
    <Container className="pb-20 pt-10 md:pt-14">
      <div className="max-w-[720px]">
        <h1 className="text-h2 font-bold text-text-primary md:text-h1">문의하기</h1>
        <p className="mt-3 text-body text-text-secondary">
          궁금한 점이나 고칠 점을 알려 주세요. 보통 영업일 기준 2~3일 안에 답장해요.
        </p>

        <section
          aria-labelledby="form-title"
          className="mt-8 rounded-card border border-border-default bg-bg-card p-5"
        >
          <h2 id="form-title" className="flex items-center gap-2 text-h4 font-semibold text-text-primary">
            <MessageSquare size={20} strokeWidth={1.75} aria-hidden="true" />
            사이트에서 바로 문의하기
          </h2>
          <div className="mt-4">
            {features.contact_form ? <ContactForm /> : <ClosedNotice {...CONTACT_CLOSED} />}
          </div>
        </section>

        <section
          aria-labelledby="mail-title"
          className="mt-8 rounded-card border border-border-default bg-bg-card p-5"
        >
          <h2 id="mail-title" className="flex items-center gap-2 text-h4 font-semibold text-text-primary">
            <Mail size={20} strokeWidth={1.75} aria-hidden="true" />
            메일로 문의하기
          </h2>
          {email ? (
            <p className="mt-2 text-body text-text-primary">
              <a href={`mailto:${email}`} className="font-semibold text-accent underline underline-offset-4">
                {email}
              </a>
            </p>
          ) : (
            <p className="mt-2 text-body text-text-secondary">
              문의 메일 주소를 준비하고 있어요. 그동안은 아래 바로가기를 써 주세요.
            </p>
          )}
          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {TOPICS.map((t) => (
              <li key={t.title} className="flex flex-col rounded-control bg-bg-surface p-4">
                <h3 className="text-body-sm font-semibold text-text-primary">{t.title}</h3>
                <p className="mt-1 flex-1 text-caption text-text-secondary">{t.text}</p>
                {email ? (
                  <a
                    href={mailto(email, t.subject)}
                    className="mt-3 inline-flex min-h-11 items-center gap-1 text-body-sm font-medium text-accent hover:text-accent-strong"
                  >
                    메일 쓰기
                    <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="shortcut-title" className="mt-8">
          <h2 id="shortcut-title" className="text-h4 font-semibold text-text-primary">
            이런 건 바로가기가 더 빨라요
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {SHORTCUTS.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-card border border-border-default bg-bg-card px-4 py-3 hover:border-border-strong"
                >
                  <span>
                    <span className="block text-body-sm font-semibold text-text-primary">{s.title}</span>
                    <span className="block text-caption text-text-secondary">{s.text}</span>
                  </span>
                  <ChevronRight
                    size={20}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className="shrink-0 text-text-tertiary"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Container>
  );
}
