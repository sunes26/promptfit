import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { boardPostPath, formatCount } from "@/lib/board";
import type { BoardPost } from "@/lib/board/schema";
import { formatRelativeTime } from "./relative-time";

function SideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="border-t-2 border-text-primary py-3 text-[0.9375rem] font-bold text-text-primary">
        {title}
      </h2>
      {children}
    </section>
  );
}

const ITEM = "border-b border-border-default py-3";
const ITEM_TITLE = "text-[0.875rem] font-medium leading-[1.4] text-text-primary hover:underline";
const ITEM_META = "mt-1 text-[0.75rem] text-text-tertiary";
const EMPTY = "border-b border-border-default py-4 text-[0.8125rem] text-text-tertiary";

export function PopularList({ posts }: { posts: readonly BoardPost[] }) {
  return (
    <SideSection title="이번 주 많이 읽은 글">
      {posts.length === 0 ? (
        <p className={EMPTY}>이번 주에 많이 읽힌 글이 아직 없어요</p>
      ) : (
        <ol role="list">
          {posts.map((post, index) => (
            <li key={post.id} className={cn(ITEM, "flex items-start gap-3")}>
              <span
                aria-hidden="true"
                className={cn(
                  "w-[18px] text-[1rem] font-black",
                  index < 3 ? "text-accent" : "text-text-tertiary",
                )}
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={boardPostPath(post.id)} className={ITEM_TITLE}>
                  {post.title}
                </Link>
                <p className={ITEM_META}>
                  조회 {formatCount(post.views)} · 댓글 {formatCount(post.commentCount)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </SideSection>
  );
}

export function UnansweredList({ posts, now }: { posts: readonly BoardPost[]; now: string }) {
  return (
    <SideSection title="답변을 기다리는 질문">
      {posts.length === 0 ? (
        <p className={EMPTY}>아직 답을 기다리는 질문이 없어요</p>
      ) : (
        <ul>
          {posts.map((post) => (
            <li key={post.id} className={ITEM}>
              <Link href={boardPostPath(post.id)} className={ITEM_TITLE}>
                {post.title}
              </Link>
              <p className={ITEM_META}>
                답변 {formatCount(post.commentCount)} · {formatRelativeTime(post.postedAt, now)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </SideSection>
  );
}

const NOTICE_LINES = [
  "개인정보, API 키, 결제 정보는 올리지 마세요",
  "질문에는 쓰던 AI 도구와 이미 해 본 시도를 적어 주세요",
  "광고·홍보 글은 안내 없이 삭제될 수 있어요",
] as const;

export function WritingNotice() {
  return (
    <section aria-labelledby="board-writing-notice" className="rounded-xl bg-bg-surface p-5">
      <h2 id="board-writing-notice" className="text-[0.875rem] font-bold text-text-primary">
        글 쓰기 전에
      </h2>
      <ul className="mt-2.5 flex flex-col gap-2.5 text-[0.8125rem] leading-[1.5] text-text-secondary">
        {NOTICE_LINES.map((line) => (
          <li key={line} className="flex gap-1.5">
            <span aria-hidden="true">·</span>
            <span>{line}</span>
          </li>
        ))}
      </ul>
      {/* TODO: 이용 규칙 페이지가 생기면 이 문구를 링크로 바꾼다. 지금은 갈 곳이 없어 링크로 만들지 않는다. */}
      <p className="mt-2.5 text-[0.8125rem] font-bold text-accent-strong">전체 이용 규칙 보기 →</p>
    </section>
  );
}

interface BoardSideProps {
  popular: readonly BoardPost[];
  unanswered: readonly BoardPost[];
  now: string;
}

export function BoardSide({ popular, unanswered, now }: BoardSideProps) {
  return (
    <aside aria-label="게시판 안내" className="mt-10 flex flex-col gap-9 pb-16 lg:mt-0 lg:pb-0">
      <PopularList posts={popular} />
      <UnansweredList posts={unanswered} now={now} />
      <WritingNotice />
    </aside>
  );
}
