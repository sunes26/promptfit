import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { toTagLevel } from "@/components/learn/course-stats";
import { Button } from "@/components/ui/Button";
import { LevelTag } from "@/components/ui/Tag";
import { LEGAL_CONTACT_EMAIL } from "@/content-legal/types";
import {
  ABOUT_DESCRIPTION,
  ABOUT_FAQ,
  ABOUT_HEADLINE,
  ABOUT_LEAD,
  ABOUT_MORE_LINKS,
  ABOUT_OFFERS,
  ABOUT_OPERATOR,
  ABOUT_PRINCIPLES,
  ABOUT_TITLE,
} from "@/lib/about";
import { getVisibleCourses } from "@/lib/content";
import { aboutPageJsonLd, faqPageJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { courseSummary } from "@/lib/seo/llms-courses";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const PATH = "/about";

export const metadata: Metadata = {
  title: ABOUT_TITLE,
  description: ABOUT_DESCRIPTION,
  alternates: { canonical: PATH },
  ...pageOpenGraph({ path: PATH, title: ABOUT_TITLE, description: ABOUT_DESCRIPTION }),
};

const TEXT_LINK =
  "inline-flex min-h-11 items-center gap-1 text-body-sm font-semibold text-accent hover:text-accent-strong";

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-h3 font-bold text-text-primary md:text-h2">
      {children}
    </h2>
  );
}

function Offers() {
  return (
    <section aria-labelledby="offers-title">
      <SectionTitle id="offers-title">여기서 배우는 것</SectionTitle>
      <ul className="mt-4 grid gap-3 md:grid-cols-3 md:gap-4">
        {ABOUT_OFFERS.map((o) => (
          <li key={o.title} className="flex flex-col rounded-card border border-border-default bg-bg-card p-5">
            <h3 className="text-body-lg font-bold text-text-primary">{o.title}</h3>
            <p className="mt-1 flex-1 text-body-sm text-text-secondary">{o.text}</p>
            <Link href={o.link.href} className={TEXT_LINK}>
              {o.link.label}
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-body-sm text-text-secondary">
        그 밖에{" "}
        {ABOUT_MORE_LINKS.map((l, i) => (
          <span key={l.href}>
            <Link href={l.href} className="font-medium text-text-primary underline underline-offset-4 hover:text-accent">
              {l.label}
            </Link>
            {i < ABOUT_MORE_LINKS.length - 1 ? ", " : ""}
          </span>
        ))}
        도 있어요.
      </p>
    </section>
  );
}

function Curriculum() {
  const courses = getVisibleCourses().filter((c) => c.status === "open");
  return (
    <section aria-labelledby="curriculum-title">
      <SectionTitle id="curriculum-title">커리큘럼 구성</SectionTitle>
      <p className="mt-2 text-body-sm text-text-secondary">
        앞 코스를 마친 뒤 다음 코스로 넘어가도록 짰어요. 어디서 시작할지 모르겠다면 5문항 진단으로 초급 코스의 시작
        강을 골라 보세요.
      </p>
      <ul className="mt-4 flex flex-col gap-3">
        {courses.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/courses/${c.slug}`}
              className="flex flex-col gap-2 rounded-card border border-border-default bg-bg-card p-5 hover:border-border-strong md:flex-row md:items-start md:gap-5"
            >
              <LevelTag level={toTagLevel(c.level)} className="self-start" />
              <span className="min-w-0 flex-1">
                <span className="block text-body font-bold text-text-primary">{c.title}</span>
                <span className="mt-1 block text-body-sm text-text-secondary">{c.summary}</span>
                <span className="mt-1 block text-caption text-text-tertiary">{courseSummary(c)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Button href="/courses/diagnostic" variant="secondary" className="mt-4 w-full md:w-auto">
        내 수준 알아보기 (5문항)
      </Button>
    </section>
  );
}

function Principles() {
  return (
    <section aria-labelledby="principles-title">
      <SectionTitle id="principles-title">이렇게 만들어요</SectionTitle>
      <ul className="mt-4 flex flex-col gap-3">
        {ABOUT_PRINCIPLES.map((p) => (
          <li key={p.title} className="border-l-[3px] border-accent pl-4">
            <h3 className="text-body font-bold text-text-primary">{p.title}</h3>
            <p className="mt-0.5 text-body-sm text-text-secondary">{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OperatorAndContact() {
  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-4">
      <section aria-labelledby="operator-title" className="rounded-card bg-bg-surface p-5">
        <h2 id="operator-title" className="text-body-lg font-bold text-text-primary">
          운영 주체
        </h2>
        <p className="mt-1 text-body-sm text-text-secondary">
          프롬핏은 {ABOUT_OPERATOR}가 직접 만들고 운영해요. 개인정보를 다루는 방법은 개인정보처리방침에 적어 두었어요.
        </p>
        <Link href="/privacy" className={TEXT_LINK}>
          개인정보처리방침 보기
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </section>
      <section aria-labelledby="contact-title" className="rounded-card bg-bg-surface p-5">
        <h2 id="contact-title" className="text-body-lg font-bold text-text-primary">
          문의
        </h2>
        <p className="mt-1 text-body-sm text-text-secondary">
          궁금한 점, 틀린 정보, 제휴는 메일이나 문의하기로 보내 주세요.
        </p>
        <p className="mt-2">
          <a
            href={`mailto:${LEGAL_CONTACT_EMAIL}`}
            className="break-all text-body font-semibold text-accent underline underline-offset-4"
          >
            {LEGAL_CONTACT_EMAIL}
          </a>
        </p>
        <Link href="/contact" className={TEXT_LINK}>
          문의하기 페이지
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

function Faq() {
  return (
    <section aria-labelledby="faq-title">
      <SectionTitle id="faq-title">자주 묻는 질문</SectionTitle>
      <dl className="mt-2">
        {ABOUT_FAQ.map((f) => (
          <div key={f.question} className="border-b border-border-default py-4">
            <dt className="text-body font-bold text-text-primary">Q. {f.question}</dt>
            <dd className="mt-1 text-body-sm text-text-secondary">{f.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={[
          aboutPageJsonLd({ title: ABOUT_TITLE, description: ABOUT_DESCRIPTION, path: PATH }),
          faqPageJsonLd(ABOUT_FAQ),
        ]}
      />
      <Container className="pb-20 pt-8 md:pb-24 md:pt-14">
        <div className="flex max-w-[960px] flex-col gap-11 md:gap-16">
          <header>
            <p className="text-label font-bold text-accent">{ABOUT_TITLE}</p>
            <h1 className="mt-3 text-h2 font-bold text-text-primary md:text-h1">{ABOUT_HEADLINE}</h1>
            <p className="mt-3 text-body text-text-secondary md:text-body-lg">{ABOUT_LEAD}</p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:gap-3">
              <Button href="/courses" variant="primary">
                학습 코스 보기
              </Button>
              <Button href="/courses/diagnostic" variant="secondary">
                내 수준 알아보기
              </Button>
            </div>
          </header>
          <Offers />
          <Curriculum />
          <Principles />
          <OperatorAndContact />
          <Faq />
        </div>
      </Container>
    </>
  );
}
