import { cn } from "@/components/ui/cn";
import type { NewsItem } from "@/lib/news/schema";

/** 이미지를 기사 원문이 아닌 곳에서 가져왔을 때만 '이미지: 출처' 링크를 붙인다(같으면 '출처:' 줄로 충분). */
export function ImageCredit({ item, className }: { item: NewsItem; className?: string }) {
  const { media } = item;
  if (media.type !== "image" || media.creditUrl === item.sourceUrl) return null;
  return (
    <span className={className}>
      이미지:{" "}
      <a
        href={media.creditUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`이미지 출처: ${media.credit} (새 창에서 열려요)`}
        className={cn("relative z-10 underline underline-offset-2 hover:text-accent-strong")}
      >
        {media.credit}
      </a>
    </span>
  );
}
