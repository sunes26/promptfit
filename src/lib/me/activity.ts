import { boardPostPath } from "@/lib/board/constants";
import { getCategoryLabel } from "@/lib/board/format";
import type { BoardPostCategory } from "@/lib/board/categories";
import { formatDotDate } from "./account";

/** 내가 쓴 글 한 줄 */
export interface MyPost {
  id: number;
  href: string;
  title: string;
  categoryLabel: string;
  date: string;
  likes: number;
  comments: number;
}

/** 내가 쓴 댓글 한 줄 */
export interface MyComment {
  id: number;
  href: string;
  excerpt: string;
  /** 어느 글에 단 댓글인지. 글이 지워졌으면 null */
  postTitle: string | null;
  date: string;
}

export interface PostRow {
  id: number;
  title: string;
  category: string;
  created_at: string;
  likes_count: number;
  comment_count: number;
}

export interface CommentRow {
  id: number;
  body: string;
  post_id: number;
  created_at: string;
  /** PostgREST 조인 결과: 단일 객체이거나 배열(관계 방향에 따라) */
  board_posts: { title: string } | { title: string }[] | null;
}

const EXCERPT_MAX = 80;

/** 줄바꿈을 공백으로 접고 길면 줄임표를 붙인다. 글자(코드 포인트) 단위라 이모지가 깨지지 않는다. */
export function excerpt(body: string, max: number = EXCERPT_MAX): string {
  const flat = body.replace(/\s+/g, " ").trim();
  const chars = Array.from(flat);
  return chars.length <= max ? flat : `${chars.slice(0, max).join("").trimEnd()}…`;
}

export function toMyPost(row: PostRow): MyPost {
  return {
    id: row.id,
    href: boardPostPath(row.id),
    title: row.title,
    categoryLabel: getCategoryLabel(row.category as BoardPostCategory),
    date: formatDotDate(row.created_at) ?? "",
    likes: row.likes_count,
    comments: row.comment_count,
  };
}

function joinedTitle(joined: CommentRow["board_posts"]): string | null {
  const one = Array.isArray(joined) ? joined[0] : joined;
  return one?.title ?? null;
}

export function toMyComment(row: CommentRow): MyComment {
  return {
    id: row.id,
    href: boardPostPath(row.post_id),
    excerpt: excerpt(row.body),
    postTitle: joinedTitle(row.board_posts),
    date: formatDotDate(row.created_at) ?? "",
  };
}
