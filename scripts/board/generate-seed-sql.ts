// 게시판 시드(src/lib/board/data)를 개발용 supabase/seed.sql 로 내보낸다.
// 실행: pnpm board:seed-sql  (= tsx scripts/board/generate-seed-sql.ts)
// 결과 파일은 로컬 `supabase db reset` 전용이다. 운영 DB에는 절대 넣지 않는다.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { BoardPost } from "../../src/lib/board/schema";

const SEED_EMAIL_DOMAIN = "seed.example.test";
const KST_OFFSET = "+09:00";
const ADMIN_CATEGORY = "notice";
const POSTED_AT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const OUT_PATH = path.join("supabase", "seed.sql");

const WARNING_HEADER = `-- ============================================================================
-- !!!  개발 전용 시드 — 운영(프로덕션) DB 에는 절대 실행하지 마세요  !!!
-- !!!  DEV-ONLY SEED — NEVER RUN THIS AGAINST PRODUCTION  !!!
--
-- 로컬 \`supabase db reset\` / 개발 DB 전용이다.
-- 가짜 계정(auth.users, <번호>@${SEED_EMAIL_DOMAIN})과 시드 글·댓글을 만들고,
-- 글 쓰기 속도 제한 트리거를 잠시 끈 뒤 되돌린다. 운영 DB 에 넣으면 가짜 계정이 생긴다.
-- 이 파일은 scripts/board/generate-seed-sql.ts 가 만든다. 직접 고치지 말고 다시 생성한다.
-- ============================================================================
`;

/** 이 파일이 끄고 켜는 트리거(테이블, 트리거 이름). 끝에서 반드시 원복한다. */
const TOGGLED_TRIGGERS: readonly (readonly [string, string])[] = [
  ["public.profiles", "profiles_guard_update"],
  ["public.board_posts", "board_posts_guard_insert"],
  ["public.board_comments", "board_comments_guard_insert"],
  ["public.board_comments", "board_comments_sync_count"],
  ["public.board_posts", "board_posts_guard_consent"],
  ["public.board_comments", "board_comments_guard_consent"],
];

/** 텍스트에 없는 태그로 달러 인용한다(따옴표·백슬래시·$$ 가 섞여도 깨지지 않는다). */
export function dollarQuote(text: string): string {
  let tag = "s";
  let n = 0;
  while (text.includes(`$${tag}$`) || `${text}`.endsWith(`$${tag}`)) {
    n += 1;
    tag = `s${n}`;
  }
  return `$${tag}$${text}$${tag}$`;
}

/** 'YYYY-MM-DDTHH:mm' (KST) -> timestamptz 리터럴. */
export function kstToTimestamptz(postedAt: string): string {
  if (!POSTED_AT_PATTERN.test(postedAt)) {
    throw new Error(`[board-seed] 날짜 형식이 올바르지 않습니다: ${postedAt}`);
  }
  return `'${postedAt}:00${KST_OFFSET}'::timestamptz`;
}

function seedUserId(index: number): string {
  return `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
}

interface SeedUser {
  readonly id: string;
  readonly email: string;
  readonly nickname: string;
  readonly isAdmin: boolean;
}

function collectUsers(posts: readonly BoardPost[]): ReadonlyMap<string, SeedUser> {
  const admins = new Set<string>();
  const names: string[] = [];
  const seen = new Set<string>();
  const add = (name: string): void => {
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  };
  for (const post of posts) {
    add(post.author);
    if (post.category === ADMIN_CATEGORY) admins.add(post.author);
    for (const comment of post.comments) add(comment.author);
  }
  const users = new Map<string, SeedUser>();
  names.forEach((nickname, index) => {
    const id = seedUserId(index);
    users.set(nickname, {
      id,
      email: `seed-user-${String(index + 1).padStart(3, "0")}@${SEED_EMAIL_DOMAIN}`,
      nickname,
      isAdmin: admins.has(nickname),
    });
  });
  return users;
}

function userRow(user: SeedUser): string {
  const meta = JSON.stringify({ nickname: user.nickname });
  return (
    `  ('00000000-0000-0000-0000-000000000000', '${user.id}', 'authenticated', 'authenticated', ` +
    `'${user.email}', '', now(), '{"provider":"email","providers":["email"]}'::jsonb, ` +
    `${dollarQuote(meta)}::jsonb, now(), now(), '', '', '', '')`
  );
}

function usersSql(users: ReadonlyMap<string, SeedUser>): string {
  const list = [...users.values()];
  const authRows = list.map(userRow).join(",\n");
  const profileRows = list
    .map((u) => `  ('${u.id}', ${dollarQuote(u.nickname)}, '${u.isAdmin ? "admin" : "member"}')`)
    .join(",\n");
  const adminIds = list.filter((u) => u.isAdmin).map((u) => `'${u.id}'`);
  const adminUpdate =
    adminIds.length > 0
      ? `update public.profiles set role = 'admin' where id in (${adminIds.join(", ")});\n`
      : "";
  return `-- 1) 개발용 가짜 계정 + 프로필 (가입 트리거가 프로필을 만들어 주므로 중복은 건너뛴다)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values
${authRows}
on conflict (id) do nothing;

insert into public.profiles (id, nickname, role) values
${profileRows}
on conflict do nothing;

-- 공지 작성자는 admin (profiles_guard_update 가 role 변경을 막으므로 위에서 트리거를 껐다)
${adminUpdate}`;
}

/** 부모 댓글이 항상 자식보다 먼저 오도록 정렬한다(안정 정렬: 최상위 -> 대댓글). */
function parentsFirst<T extends { readonly replyTo?: number }>(comments: readonly T[]): T[] {
  return [...comments.filter((c) => c.replyTo === undefined), ...comments.filter((c) => c.replyTo !== undefined)];
}

function postRow(post: BoardPost, users: ReadonlyMap<string, SeedUser>): string {
  const author = users.get(post.author);
  if (!author) throw new Error(`[board-seed] 작성자를 찾지 못했습니다: ${post.author}`);
  const prompt = post.promptBlock === undefined ? "null" : dollarQuote(post.promptBlock);
  const pinned = post.category === ADMIN_CATEGORY ? "true" : "false";
  const ts = kstToTimestamptz(post.postedAt);
  return (
    `  (${post.id}, '${author.id}', '${post.category}', ${dollarQuote(post.title)}, ` +
    `${dollarQuote(post.body.join("\n"))}, ${prompt}, ${pinned}, ${post.views}, ${post.likes}, ` +
    `${post.commentCount}, ${ts}, ${ts})`
  );
}

function commentsSql(posts: readonly BoardPost[], users: ReadonlyMap<string, SeedUser>): string {
  let nextId = 1;
  const rows: string[] = [];
  for (const post of posts) {
    // 시드 댓글 id 는 글마다 1부터 다시 시작하므로 전역 id 로 다시 매긴다.
    const idMap = new Map<number, number>();
    const ordered = parentsFirst(post.comments);
    for (const comment of ordered) idMap.set(comment.id, nextId++);
    for (const comment of ordered) {
      const author = users.get(comment.author);
      if (!author) throw new Error(`[board-seed] 작성자를 찾지 못했습니다: ${comment.author}`);
      const parent = comment.replyTo === undefined ? undefined : idMap.get(comment.replyTo);
      if (comment.replyTo !== undefined && parent === undefined) {
        throw new Error(`[board-seed] 글 ${post.id}: 댓글 ${comment.id}의 부모 ${comment.replyTo}가 없습니다.`);
      }
      rows.push(
        `  (${idMap.get(comment.id)}, ${post.id}, '${author.id}', ${parent ?? "null"}, ` +
          `${dollarQuote(comment.body.join("\n"))}, ${comment.likes}, ${kstToTimestamptz(comment.postedAt)})`,
      );
    }
  }
  if (rows.length === 0) return "-- (댓글 없음)\n";
  return `insert into public.board_comments (id, post_id, author_id, parent_id, body, likes_count, created_at)
overriding system value values
${rows.join(",\n")};
`;
}

const triggerSql = (action: "disable" | "enable"): string =>
  TOGGLED_TRIGGERS.map(([table, trigger]) => `alter table ${table} ${action} trigger ${trigger};`).join("\n");

/** 시드 글 목록을 개발용 seed.sql 본문으로 만든다(순수 함수). */
export function buildSeedSql(posts: readonly BoardPost[]): string {
  const users = collectUsers(posts);
  const postRows = posts.map((p) => postRow(p, users)).join(",\n");
  const postsInsert =
    posts.length === 0
      ? "-- (글 없음)\n"
      : `insert into public.board_posts (id, author_id, category, title, body, prompt_block, pinned, views, likes_count, comment_count, created_at, updated_at)
overriding system value values
${postRows};
`;

  return `${WARNING_HEADER}
begin;

-- 속도 제한·집계·역할 보호 트리거를 잠시 끈다. 아래 값(views, likes, comment_count)은 시드 값을 그대로 쓴다.
${triggerSql("disable")}

${usersSql(users)}
-- 2) 글 (시드 id 그대로)
${postsInsert}
-- 3) 댓글 (부모 먼저, 전역 id 재부여)
${commentsSql(posts, users)}
-- 4) identity 시퀀스를 max(id)+1 로 맞춘다 (이후 새 글·댓글이 시드 id 와 겹치지 않게)
select setval(pg_get_serial_sequence('public.board_posts', 'id'), coalesce((select max(id) from public.board_posts), 0) + 1, false);
select setval(pg_get_serial_sequence('public.board_comments', 'id'), coalesce((select max(id) from public.board_comments), 0) + 1, false);

-- 5) 트리거 원복
${triggerSql("enable")}

commit;
`;
}

export async function main(): Promise<void> {
  const { BOARD_POSTS } = await import("../../src/lib/board/data/index");
  const sql = buildSeedSql(BOARD_POSTS);
  await mkdir(path.dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, sql, "utf8");
  const commentCount = BOARD_POSTS.reduce((sum, p) => sum + p.comments.length, 0);
  console.log(`[board-seed] ${OUT_PATH} 작성: 글 ${BOARD_POSTS.length}건, 댓글 ${commentCount}건 (개발 전용)`);
}

if (/[\\/]generate-seed-sql\.ts$/.test(process.argv[1] ?? "")) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
