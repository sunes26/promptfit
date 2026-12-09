"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, MessageCircle, PenLine } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { BOARD_BASE_PATH, BOARD_WRITE_PATH } from "@/lib/board/constants";
import { toMyComment, toMyPost, type CommentRow, type MyComment, type MyPost, type PostRow } from "@/lib/me/activity";
import { loadBrowserClient } from "@/lib/me/useAccount";
import { useMeAccount } from "../AccountProvider";
import { AccountPlaceholder, LoginRequired } from "../LoginRequired";

const POST_LIMIT = 20;
const COMMENT_LIMIT = 50;
const COMMENTS_PER_PAGE = 7;

interface Activity {
  posts: MyPost[];
  postTotal: number;
  comments: MyComment[];
  commentTotal: number;
}

type Load = { status: "loading" } | { status: "error" } | { status: "ready"; activity: Activity };

async function loadActivity(userId: string): Promise<Activity> {
  const supabase = await loadBrowserClient();
  const [posts, comments] = await Promise.all([
    supabase
      .from("board_posts")
      .select("id, title, category, created_at, likes_count, comment_count", { count: "exact" })
      .eq("author_id", userId)
      .order("created_at", { ascending: false })
      .limit(POST_LIMIT),
    supabase
      .from("board_comments")
      .select("id, body, post_id, created_at, board_posts(title)", { count: "exact" })
      .eq("author_id", userId)
      .order("created_at", { ascending: false })
      .limit(COMMENT_LIMIT),
  ]);
  if (posts.error || comments.error) throw new Error("활동을 불러오지 못했어요.");
  const postRows = (posts.data ?? []) as PostRow[];
  const commentRows = (comments.data ?? []) as unknown as CommentRow[];
  return {
    posts: postRows.map(toMyPost),
    postTotal: posts.count ?? postRows.length,
    comments: commentRows.map(toMyComment),
    commentTotal: comments.count ?? commentRows.length,
  };
}

function SectionTitle({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <h2 id={id} className="mb-2.5 text-h3 font-bold text-text-primary md:mb-4 md:text-h2">
      {title}
      <span className="ml-2 text-accent">{count}</span>
    </h2>
  );
}

function PostList({ posts }: { posts: readonly MyPost[] }) {
  return (
    <ul className="overflow-hidden rounded-card border border-border-default bg-bg-card">
      {posts.map((post) => (
        <li key={post.id} className="border-b border-border-default last:border-b-0">
          <Link href={post.href} className="flex flex-col gap-2 px-4 py-4 hover:bg-bg-surface md:flex-row md:items-center md:gap-4 md:px-6">
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex items-center gap-2.5">
                <span className="shrink-0 rounded-full bg-accent-weak px-2.5 py-0.5 text-caption font-bold text-accent-strong">
                  {post.categoryLabel}
                </span>
                <span className="min-w-0 break-words text-body-sm font-bold text-text-primary md:text-body">{post.title}</span>
              </span>
              <span className="text-caption text-text-secondary">{post.date}</span>
            </span>
            <span className="flex shrink-0 items-center gap-4 text-caption text-text-secondary">
              <span className="inline-flex items-center gap-1" aria-label={`추천 ${post.likes}개`}>
                <Heart size={16} strokeWidth={1.75} aria-hidden="true" />
                {post.likes}
              </span>
              <span className="inline-flex items-center gap-1" aria-label={`댓글 ${post.comments}개`}>
                <MessageCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                {post.comments}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CommentList({ comments }: { comments: readonly MyComment[] }) {
  return (
    <ul className="overflow-hidden rounded-card border border-border-default bg-bg-card">
      {comments.map((comment) => (
        <li key={comment.id} className="flex items-start justify-between gap-4 border-b border-border-default px-4 py-4 last:border-b-0 md:px-6">
          <div className="min-w-0">
            <p className="break-words text-body-sm text-text-primary">{comment.excerpt}</p>
            <p className="mt-1 text-caption text-text-secondary">
              {comment.postTitle ? `${comment.postTitle} · ` : ""}
              {comment.date}
            </p>
          </div>
          <Link href={comment.href} className="shrink-0 text-caption font-semibold text-accent-strong underline underline-offset-4">
            원글 보기
          </Link>
        </li>
      ))}
    </ul>
  );
}

function EmptyActivity() {
  return (
    <EmptyState
      icon={PenLine}
      title="아직 쓴 글이나 댓글이 없어요"
      text="게시판에서 궁금한 점을 물어보거나 알게 된 팁을 나눠 보세요."
      action={<Button href={BOARD_WRITE_PATH}>글 쓰러 가기</Button>}
    />
  );
}

function ActivityBody({ userId }: { userId: string }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [shown, setShown] = useState(COMMENTS_PER_PAGE);

  useEffect(() => {
    let cancelled = false;
    loadActivity(userId)
      .then((activity) => !cancelled && setLoad({ status: "ready", activity }))
      .catch(() => !cancelled && setLoad({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (load.status === "loading") return <AccountPlaceholder label="내 활동" />;
  if (load.status === "error") {
    return (
      <p role="alert" className="rounded-card bg-pen-red-weak p-5 text-body-sm text-pen-red">
        활동을 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.
      </p>
    );
  }

  const { posts, postTotal, comments, commentTotal } = load.activity;
  if (posts.length === 0 && comments.length === 0) return <EmptyActivity />;

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <section aria-labelledby="me-posts">
        <div className="flex items-baseline justify-between">
          <SectionTitle id="me-posts" title="내가 쓴 글" count={postTotal} />
          <Link href={BOARD_BASE_PATH} className="text-body-sm font-semibold text-accent-strong underline underline-offset-4">
            게시판 가기
          </Link>
        </div>
        {posts.length > 0 ? <PostList posts={posts} /> : <p className="text-body-sm text-text-secondary">아직 쓴 글이 없어요.</p>}
      </section>
      <section aria-labelledby="me-comments">
        <SectionTitle id="me-comments" title="내가 쓴 댓글" count={commentTotal} />
        {comments.length > 0 ? (
          <>
            <CommentList comments={comments.slice(0, shown)} />
            {shown < comments.length ? (
              <Button variant="secondary" className="mt-4 w-full" onClick={() => setShown((n) => n + COMMENTS_PER_PAGE)}>
                댓글 더 보기
              </Button>
            ) : null}
          </>
        ) : (
          <p className="text-body-sm text-text-secondary">아직 쓴 댓글이 없어요.</p>
        )}
      </section>
    </div>
  );
}

/** 활동: 내가 쓴 글과 댓글. 게시판 읽기 권한(RLS) 그대로 브라우저에서 불러온다. */
export function ActivityPanel() {
  const { state } = useMeAccount();
  if (state.status === "loading") return <AccountPlaceholder label="내 활동" />;
  if (state.status === "guest") return <LoginRequired what="내 활동" />;
  return <ActivityBody userId={state.account.id} />;
}
