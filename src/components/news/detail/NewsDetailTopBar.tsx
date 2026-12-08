import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { formatIssueNumber, NEWS_BASE_PATH, newsWeekPath } from "@/lib/news";
import type { NewsWeek } from "@/lib/news";
import { SITE } from "@/lib/site";

interface NewsDetailTopBarProps {
  week: NewsWeek;
  itemId: number;
}

/** 본문 위 띠: 주간 전체소식으로 돌아가는 버튼 + 경로. 모바일은 두 줄로 쌓는다. */
export function NewsDetailTopBar({ week, itemId }: NewsDetailTopBarProps) {
  const weekPath = newsWeekPath(week.slug);
  return (
    <div className="border-b border-border-default">
      <Container className="flex flex-col items-start gap-1 py-4 md:flex-row md:items-center md:justify-between md:gap-3 md:py-5 max-md:[&_nav_a]:min-h-8">
        <Link
          href={weekPath}
          className="inline-flex min-h-11 items-center gap-1 rounded-button bg-bg-surface px-3 text-[0.8125rem] md:px-4 md:text-[0.8438rem] font-bold text-text-primary transition-colors hover:bg-bg-surface-2"
        >
          <span aria-hidden="true">‹</span>
          {week.shortLabel} 전체소식으로
        </Link>
        <Breadcrumb
          baseUrl={SITE.url}
          items={[
            { label: "최신소식", href: NEWS_BASE_PATH },
            { label: week.shortLabel, href: weekPath },
            { label: `소식 #${formatIssueNumber(itemId)}` },
          ]}
        />
      </Container>
    </div>
  );
}
