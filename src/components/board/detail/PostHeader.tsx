import { formatBoardDateTime, formatCount, getCategoryLabel } from "@/lib/board";
import type { BoardPost } from "@/lib/board/schema";
import { StaffBadge } from "../StaffBadge";

interface PostHeaderProps {
  post: BoardPost;
}

const SEPARATOR = (
  <span aria-hidden="true" className="text-border-strong">
    ·
  </span>
);

/**
 * 분류 · 제목 · 메타. 목록의 '해결' 칩은 여기에 두지 않는다(상세 헤더에서는 뺀다).
 * 추천 수는 모바일 시안에서 메타 줄에 없어 md부터 보인다(추천 버튼에 같은 수가 있다).
 */
export function PostHeader({ post }: PostHeaderProps) {
  return (
    <header className="flex flex-col items-start gap-2.5 border-y border-t-2 border-text-primary px-5 py-4 md:gap-3 md:px-0 md:pb-[18px] md:pt-5">
      <p className="text-[0.75rem] font-bold leading-none text-accent md:text-[0.8125rem]">
        {getCategoryLabel(post.category)}
      </p>
      <h1 className="text-[1.25rem] font-bold leading-[1.4] text-text-primary md:text-[1.625rem] md:leading-[1.35]">
        {post.title}
      </h1>
      <ul className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem] text-text-secondary md:gap-x-3.5 md:text-[0.8125rem]">
        <li className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-text-primary md:text-[0.875rem]">
          {post.author}
          {post.isStaff ? <StaffBadge /> : null}
        </li>
        <li className="flex gap-2 md:gap-3.5">
          {SEPARATOR}
          <time dateTime={post.postedAt}>{formatBoardDateTime(post.postedAt)}</time>
          {post.editedAt ? (
            <span title={`${formatBoardDateTime(post.editedAt)}에 수정`}>수정됨</span>
          ) : null}
        </li>
        <li className="flex gap-2 md:gap-3.5">
          {SEPARATOR}
          <span>조회 {formatCount(post.views)}</span>
        </li>
        <li className="hidden gap-3.5 md:flex">
          {SEPARATOR}
          <span>추천 {formatCount(post.likes)}</span>
        </li>
        <li className="flex gap-2 md:gap-3.5">
          {SEPARATOR}
          <span>댓글 {formatCount(post.commentCount)}</span>
        </li>
      </ul>
    </header>
  );
}
