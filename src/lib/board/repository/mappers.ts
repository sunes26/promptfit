import { deepFreeze } from "@/lib/news/data/freeze";
import type { Database } from "@/lib/supabase/database.types";
import { boardCommentSchema, boardPostSchema, type BoardComment, type BoardPost } from "../schema";

type PostRow = Database["public"]["Tables"]["board_posts"]["Row"];
type CommentRow = Database["public"]["Tables"]["board_comments"]["Row"];

interface AuthorJoin {
  readonly nickname: string;
  /** profiles.is_staff(0029, role 기준 생성 열). 오래된 응답엔 없을 수 있다 */
  readonly is_staff?: boolean | null;
}

/** `author:profiles!author_id(nickname, is_staff)` 조인이 붙은 글 행. 프로필이 없으면 author는 null. */
export type PostRowWithAuthor = PostRow & { readonly author: AuthorJoin | null };
export type CommentRowWithAuthor = CommentRow & { readonly author: AuthorJoin | null };

export const DELETED_MEMBER_NAME = "탈퇴한 회원";

/** DB가 탈퇴한 계정의 닉네임을 '탈퇴한회원' + 아이디 앞 6자리로 바꿔 둔다(0006_account_settings). 화면에는 고정 이름만 보인다. */
const WITHDRAWN_NICKNAME_PREFIX = "탈퇴한회원";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const MINUTE_LENGTH = "YYYY-MM-DDTHH:mm".length;

/** timestamptz(ISO)를 KST 기준 'YYYY-MM-DDTHH:mm'로 바꾼다. 해석할 수 없으면 오류. */
export function toKstMinute(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) throw new Error(`시각을 해석할 수 없어요: ${iso}`);
  return new Date(ms + KST_OFFSET_MS).toISOString().slice(0, MINUTE_LENGTH);
}

/** 줄바꿈으로 문단을 나누고 빈 줄은 버린다. 비어 있어도 문단은 최소 1개. */
export function splitParagraphs(text: string): string[] {
  const paragraphs = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  return paragraphs.length > 0 ? paragraphs : [""];
}

type AuthorJoinValue = AuthorJoin | readonly AuthorJoin[] | null | undefined;

function firstJoin(join: AuthorJoinValue): AuthorJoin | undefined {
  return (Array.isArray(join) ? join[0] : join) as AuthorJoin | undefined;
}

function authorName(join: AuthorJoinValue): string {
  const nickname = firstJoin(join)?.nickname;
  if (!nickname || nickname.length === 0 || nickname.startsWith(WITHDRAWN_NICKNAME_PREFIX)) {
    return DELETED_MEMBER_NAME;
  }
  return nickname;
}

/**
 * 운영진 배지 여부. 서버가 역할로 계산한 is_staff가 정확히 true일 때만.
 * 닉네임 문자열로는 절대 판단하지 않는다(사칭 방지). 탈퇴 회원으로 보이면 배지 없음.
 */
export function isStaffAuthor(join: AuthorJoinValue): boolean {
  if (authorName(join) === DELETED_MEMBER_NAME) return false;
  return firstJoin(join)?.is_staff === true;
}

function toComment(row: CommentRowWithAuthor, postAuthorId: string): BoardComment | undefined {
  try {
    const parsed = boardCommentSchema.safeParse({
      id: row.id,
      author: authorName(row.author),
      isStaff: isStaffAuthor(row.author),
      isPostAuthor: row.author_id === postAuthorId,
      postedAt: toKstMinute(row.created_at),
      body: splitParagraphs(row.body),
      likes: row.likes_count,
      replyTo: row.parent_id ?? undefined,
      authorId: row.author_id,
    });
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

/** 댓글 행(오래된 순으로 받은 그대로)을 변환한다. 깨진 행은 건너뛴다. */
export function mapCommentRows(rows: readonly CommentRowWithAuthor[], postAuthorId: string): BoardComment[] {
  return rows.flatMap((row) => {
    const comment = toComment(row, postAuthorId);
    return comment ? [comment] : [];
  });
}

/** 글 행 하나를 BoardPost로 바꾼다. 분류가 없거나 값이 깨졌으면 undefined. 결과는 동결된다. */
export function mapPostRow(
  row: PostRowWithAuthor,
  commentRows: readonly CommentRowWithAuthor[] = [],
): BoardPost | undefined {
  try {
    const parsed = boardPostSchema.safeParse({
      id: row.id,
      category: row.category,
      title: row.title,
      author: authorName(row.author),
      isStaff: isStaffAuthor(row.author),
      postedAt: toKstMinute(row.created_at),
      editedAt: row.edited_at ? toKstMinute(row.edited_at) : undefined,
      authorId: row.author_id,
      views: row.views,
      likes: row.likes_count,
      commentCount: row.comment_count,
      body: splitParagraphs(row.body),
      bodyRaw: row.body,
      promptBlock: row.prompt_block ?? undefined,
      comments: mapCommentRows(commentRows, row.author_id),
    });
    return parsed.success ? deepFreeze(parsed.data) : undefined;
  } catch {
    return undefined;
  }
}

/** 목록용. 유효하지 않은 행만 버리고 순서를 지킨다. */
export function mapPostRows(rows: readonly PostRowWithAuthor[]): BoardPost[] {
  return rows.flatMap((row) => {
    const post = mapPostRow(row);
    return post ? [post] : [];
  });
}
