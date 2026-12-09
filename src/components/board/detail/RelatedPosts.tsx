import Link from "next/link";
import { boardPostPath, formatCount } from "@/lib/board";
import type { BoardPost } from "@/lib/board/schema";

interface RelatedPostsProps {
  /** 같은 분류의 인기 글(현재 글 제외, 최대 3개). 비어 있으면 이 영역은 그리지 않는다. */
  posts: readonly BoardPost[];
  /** 분류 이름 — 질문이면 '질문', 아니면 '글' */
  noun: string;
}

/** 데스크톱 오른쪽 열: 같은 분류의 인기 글 + 글 쓰기 전에. 모바일 시안에는 없다. */
export function RelatedPosts({ posts, noun }: RelatedPostsProps) {
  return (
    <aside aria-label="관련 글과 안내" className="hidden w-[296px] shrink-0 flex-col gap-9 lg:flex">
      {posts.length > 0 ? (
        <section aria-labelledby="board-related-heading">
          <h2 id="board-related-heading" className="border-t-2 border-text-primary py-3 text-[0.9375rem] font-bold leading-none text-text-primary">
            같은 분류의 인기 {noun}
          </h2>
          <ul>
            {posts.map((post) => (
              <li key={post.id} className="flex flex-col gap-1 border-b border-border-default py-3">
                <Link href={boardPostPath(post.id)} className="text-[0.875rem] font-medium leading-[1.4] text-text-primary hover:underline underline-offset-2">
                  {post.title}
                </Link>
                <p className="text-[0.75rem] text-text-tertiary">댓글 {formatCount(post.commentCount)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="board-guide-heading" className="flex flex-col gap-2.5 rounded-button bg-bg-surface p-5">
        <h2 id="board-guide-heading" className="text-[0.875rem] font-bold leading-none text-text-primary">
          글 쓰기 전에
        </h2>
        <ul className="flex flex-col gap-2.5 text-[0.8125rem] leading-[1.5] text-text-secondary">
          <li>· 개인정보, API 키, 결제 정보는 올리지 마세요</li>
          <li>· 질문에는 쓰던 AI 도구와 이미 해 본 시도를 적어 주세요</li>
        </ul>
      </section>
    </aside>
  );
}
