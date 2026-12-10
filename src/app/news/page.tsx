import type { Metadata } from "next";
import { LatestIssueCard } from "@/components/news/list/LatestIssueCard";
import { NewsListHero } from "@/components/news/list/NewsListHero";
import { NewsNoticeBar } from "@/components/news/list/NewsNoticeBar";
import { SubscribeBand } from "@/components/news/list/SubscribeBand";
import { WeekCardGrid } from "@/components/news/list/WeekCardGrid";
import { Container } from "@/components/layout/Container";
import { currentEmailConfig } from "@/lib/email/config";
import { currentNewsletterEnv, isNewsletterSignupOpen } from "@/lib/email/newsletter";
import { NEWS_BASE_PATH, getAllWeeks, getLatestWeek } from "@/lib/news";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "AI 최신소식";
const DESCRIPTION =
  "매주 월요일 발행하는 주간 AI 트렌드 뉴스레터. 한 주의 핵심 AI 뉴스 10개 이상을 카드 브리핑으로 한눈에 읽어보세요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: NEWS_BASE_PATH },
  ...pageOpenGraph({ path: NEWS_BASE_PATH, title: TITLE, description: DESCRIPTION }),
};

export default function NewsListPage() {
  const latest = getLatestWeek();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: TITLE, path: NEWS_BASE_PATH },
        ])}
      />
      <NewsListHero />
      <NewsNoticeBar week={latest} />
      <Container as="section" className="pt-12 md:pt-14">
        <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-label font-bold tracking-wide text-accent">WEEKLY ARCHIVE</p>
            <h2 id="news-archive-title" className="mt-1 text-h3 font-extrabold text-text-primary md:text-h2">
              주차별 뉴스레터 모아보기
            </h2>
          </div>
          <p className="text-caption text-text-tertiary">카드를 클릭하면 주간 전체소식으로 이동합니다</p>
        </div>
        <LatestIssueCard week={latest} />
        <WeekCardGrid weeks={getAllWeeks()} />
      </Container>
      {/* 실제로 메일을 보낼 수 있을 때만 구독을 받는다(보내지 않을 주소를 모으지 않는다). */}
      {isNewsletterSignupOpen(currentEmailConfig(), currentNewsletterEnv()) ? <SubscribeBand /> : null}
    </>
  );
}
