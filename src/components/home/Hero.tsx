import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import type { PublicLesson } from "@/lib/content";
import { LessonPreviewCard } from "./LessonPreviewCard";

export interface QuickLink {
  label: string;
  href: string;
}

interface Props {
  firstLessonHref: string;
  previewLesson: PublicLesson | undefined;
  stats: string;
  quickLinks: readonly QuickLink[];
}

export function Hero({ firstLessonHref, previewLesson, stats, quickLinks }: Props) {
  return (
    <section aria-labelledby="home-title" className="py-12 md:py-20">
      <Container className="grid items-center gap-10 md:grid-cols-2 md:gap-14">
        <div>
          <h1 id="home-title" className="text-h2 font-bold md:text-display">
            AI 쓰는 법,
            <br />
            처음부터 차근차근 배워요
          </h1>
          <p className="mt-5 max-w-[34rem] text-body-sm text-text-secondary md:text-body">
            ChatGPT·Claude·Gemini 가입부터 좋은 질문법, 업무에 쓰는 법까지. 10분짜리 강의와 따라 하는
            예시로 배우고 퀴즈로 확인해요. 모두 무료예요.
          </p>
          {/* 모바일은 버튼을 세로로 쌓아 글꼴 교체 때 줄바꿈이 달라져 화면이 밀리지 않게 한다. */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button href={firstLessonHref} size="lg">
              초급 1강 시작하기
            </Button>
            <Button href="/guides" variant="secondary" size="lg">
              가이드 둘러보기
            </Button>
          </div>
          <p className="mt-6 text-caption font-medium text-text-secondary">{stats}</p>
          {quickLinks.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 text-caption text-text-secondary">
              <span>자주 찾는 것</span>
              <ul className="flex flex-wrap gap-x-4">
                {quickLinks.map((q) => (
                  <li key={q.href}>
                    <Link href={q.href} className="link inline-flex min-h-11 items-center">
                      {q.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {previewLesson ? <LessonPreviewCard lesson={previewLesson} /> : null}
      </Container>
    </section>
  );
}
