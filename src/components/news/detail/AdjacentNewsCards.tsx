import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { formatIssueNumber, newsItemPath } from "@/lib/news";
import type { NewsItem } from "@/lib/news";

interface AdjacentNewsCardsProps {
  weekSlug: string;
  prev?: NewsItem;
  next?: NewsItem;
}

interface AdjacentCardProps {
  weekSlug: string;
  item: NewsItem;
  label: string;
  className?: string;
}

function AdjacentCard({ weekSlug, item, label, className }: AdjacentCardProps) {
  return (
    <Link
      href={newsItemPath(weekSlug, item.id)}
      className={cn(
        "flex flex-col gap-2 rounded-[20px] border border-border-strong bg-bg-card px-[18px] py-4 md:rounded-[16px] md:px-[22px] md:py-5 transition-colors hover:border-accent-border hover:bg-accent-weak",
        className,
      )}
    >
      <span className="text-label font-bold leading-[1.4] text-text-secondary">{label}</span>
      <span className="line-clamp-3 text-[0.9062rem] font-bold leading-[1.5] text-text-primary md:leading-[1.45]">
        <span className="text-accent md:text-text-primary">#{formatIssueNumber(item.id)}</span> {item.title}
      </span>
    </Link>
  );
}

/** 이전·다음 소식. 첫 소식엔 이전, 마지막엔 다음이 없으므로 그쪽 카드는 그리지 않는다(다음 카드는 항상 오른쪽 칸). */
export function AdjacentNewsCards({ weekSlug, prev, next }: AdjacentNewsCardsProps) {
  if (!prev && !next) return null;
  return (
    <nav aria-label="이전·다음 소식" className="grid gap-3 md:grid-cols-2 md:gap-4">
      {prev ? <AdjacentCard weekSlug={weekSlug} item={prev} label="← 이전 소식" /> : null}
      {next ? <AdjacentCard weekSlug={weekSlug} item={next} label="다음 소식 →" className="md:col-start-2" /> : null}
    </nav>
  );
}
