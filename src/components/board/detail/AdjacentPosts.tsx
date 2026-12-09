import Link from "next/link";
import { boardPostPath, currentBoardNow, formatBoardDate } from "@/lib/board";
import type { BoardPost } from "@/lib/board/schema";
import { cn } from "@/components/ui/cn";

interface AdjacentRowProps {
  label: string;
  post: BoardPost | undefined;
  now: string;
  first?: boolean;
}

function AdjacentRow({ label, post, now, first = false }: AdjacentRowProps) {
  return (
    <li
      className={cn(
        "flex items-center gap-4 border-b py-3.5",
        first ? "border-t-2 border-t-text-primary border-b-border-default" : "border-b-border-default",
      )}
    >
      <span className="w-14 shrink-0 text-[0.8125rem] font-bold text-text-secondary">{label}</span>
      {post ? (
        <>
          <Link
            href={boardPostPath(post.id)}
            className="min-w-0 flex-1 text-[0.875rem] font-medium text-text-primary hover:underline underline-offset-2"
          >
            {post.title}
          </Link>
          <time
            dateTime={post.postedAt}
            className="shrink-0 whitespace-nowrap text-[0.75rem] text-text-tertiary"
          >
            {formatBoardDate(post.postedAt, now)}
          </time>
        </>
      ) : (
        <span className="text-[0.875rem] text-text-tertiary">{label}이 없어요.</span>
      )}
    </li>
  );
}

interface AdjacentPostsProps {
  prev?: BoardPost;
  next?: BoardPost;
  className?: string;
  /**
   * 'YYYY-MM-DDTHH:mm'(KST) 기준 시각. 생략하면 렌더 시점의 현재 시각이므로
   * 요청 시점이 보장된 서버 컴포넌트 트리(예: `await io()` 뒤)에서만 생략한다.
   */
  now?: string;
}

/** 다음글(더 오래된 글) 위, 이전글(더 최신 글) 아래 — 시안 순서. 모바일 시안에는 없어 className으로 숨긴다. */
export function AdjacentPosts({ prev, next, className, now = currentBoardNow() }: AdjacentPostsProps) {
  return (
    <nav aria-label="이전글·다음글" className={className}>
      <ul>
        <AdjacentRow label="다음글" post={next} now={now} first />
        <AdjacentRow label="이전글" post={prev} now={now} />
      </ul>
    </nav>
  );
}
