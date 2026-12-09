import { NewsCard } from "@/components/news/NewsCard";
import type { NewsItem } from "@/lib/news/schema";

export interface NewsCardGridProps {
  weekSlug: string;
  items: readonly NewsItem[];
  bookmarkedIds: ReadonlySet<number>;
  onToggleBookmark: (id: number) => void;
  summaryOnly?: boolean;
}

export function NewsCardGrid({ weekSlug, items, bookmarkedIds, onToggleBookmark, summaryOnly }: NewsCardGridProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {items.map((item, index) => (
        <NewsCard
          key={item.id}
          weekSlug={weekSlug}
          item={item}
          bookmarked={bookmarkedIds.has(item.id)}
          onToggleBookmark={onToggleBookmark}
          summaryOnly={summaryOnly}
          priority={index === 0}
        />
      ))}
    </div>
  );
}
