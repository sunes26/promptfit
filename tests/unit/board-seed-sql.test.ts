import { describe, expect, it } from "vitest";
import { BOARD_POSTS } from "@/lib/board/data";
import type { BoardPost } from "@/lib/board/schema";
import { buildSeedSql, dollarQuote, kstToTimestamptz } from "../../scripts/board/generate-seed-sql";

function post(overrides: Partial<BoardPost> = {}): BoardPost {
  return {
    id: 7,
    category: "question",
    title: "따옴표 ' 와 \\ 백슬래시",
    author: "새벽두시",
    postedAt: "2026-12-09T09:41",
    views: 120,
    likes: 3,
    commentCount: 5,
    body: ["첫 문단 it's here", "둘째 문단 $$ 달러"],
    promptBlock: "프롬프트 'quoted' $s$ 안",
    comments: [
      {
        id: 2,
        author: "마카롱좋아",
        isPostAuthor: false,
        postedAt: "2026-12-09T10:00",
        body: ["답글"],
        likes: 1,
        replyTo: 1,
      },
      {
        id: 1,
        author: "새벽두시",
        isPostAuthor: true,
        postedAt: "2026-12-09T09:50",
        body: ["부모"],
        likes: 2,
      },
    ],
    ...overrides,
  };
}

describe("buildSeedSql", () => {
  const sql = buildSeedSql([
    post(),
    post({ id: 1, category: "notice", author: "프롬핏 운영팀", comments: [], promptBlock: undefined }),
  ]);

  it("파일 맨 위에 운영 금지 경고가 있다", () => {
    const head = sql.split("\n").slice(0, 4).join("\n");
    expect(head).toContain("운영");
    expect(head).toContain("NEVER");
    expect(sql.startsWith("--")).toBe(true);
  });

  it("따옴표·달러가 섞인 문자열을 깨지지 않게 인용한다", () => {
    expect(sql).toContain("$s$따옴표 ' 와 \\ 백슬래시$s$");
    expect(sql).toContain("$s1$프롬프트 'quoted' $s$ 안$s1$");
    expect(dollarQuote("a$s")).toBe("$s1$a$s$s1$");
  });

  it("KST 를 +09:00 timestamptz 로 해석한다", () => {
    expect(kstToTimestamptz("2026-12-09T09:41")).toBe("'2026-12-09T09:41:00+09:00'::timestamptz");
    expect(sql).toContain("'2026-12-09T09:41:00+09:00'::timestamptz");
    expect(() => kstToTimestamptz("2026-12-09 09:41")).toThrow();
  });

  it("문단은 개행으로 합치고 집계 값은 시드 값을 쓴다", () => {
    expect(sql).toContain("$s$첫 문단 it's here\n둘째 문단 $$ 달러$s$");
    expect(sql).toMatch(/\(7, '[0-9a-f-]+', 'question', [\s\S]*?, false, 120, 3, 5, /);
  });

  it("부모 댓글이 자식보다 먼저 insert 되고 parent_id 가 전역 id 로 매핑된다", () => {
    const parentIdx = sql.indexOf("$s$부모$s$");
    const childIdx = sql.indexOf("$s$답글$s$");
    expect(parentIdx).toBeGreaterThan(-1);
    expect(parentIdx).toBeLessThan(childIdx);
    expect(sql).toMatch(/\(1, 7, '[0-9a-f-]+', null, \$s\$부모/);
    expect(sql).toMatch(/\(2, 7, '[0-9a-f-]+', 1, \$s\$답글/);
  });

  it("시퀀스 보정, 트리거 끄기/켜기, 공지 작성자 admin 이 들어있다", () => {
    expect(sql).toContain("setval(pg_get_serial_sequence('public.board_posts', 'id')");
    expect(sql).toContain("setval(pg_get_serial_sequence('public.board_comments', 'id')");
    expect(sql).toContain("alter table public.board_posts disable trigger board_posts_guard_insert;");
    expect(sql).toContain("alter table public.board_posts enable trigger board_posts_guard_insert;");
    expect(sql).toContain("update public.profiles set role = 'admin'");
    expect(sql).toContain("@seed.example.test");
    expect(sql).toContain("overriding system value");
  });
});

describe("실제 BOARD_POSTS", () => {
  const sql = buildSeedSql(BOARD_POSTS);

  it("크래시 없이 글 46건 insert 를 만든다", () => {
    expect(BOARD_POSTS).toHaveLength(46);
    const block = sql.slice(sql.indexOf("insert into public.board_posts"), sql.indexOf("-- 3)"));
    const rows = block.match(/^ {2}\(\d+, '/gm) ?? [];
    expect(rows).toHaveLength(46);
  });

  it("DB check 제약(본문 길이·제목 길이)을 만족한다", () => {
    for (const p of BOARD_POSTS) {
      const body = p.body.join("\n");
      expect(body.length, `post ${p.id} body`).toBeGreaterThanOrEqual(10);
      expect(body.length, `post ${p.id} body`).toBeLessThanOrEqual(5000);
      expect(p.title.length, `post ${p.id} title`).toBeGreaterThanOrEqual(2);
      expect(p.title.length, `post ${p.id} title`).toBeLessThanOrEqual(p.category === "notice" ? 120 : 80);
      for (const c of p.comments) {
        const cb = c.body.join("\n");
        expect(cb.length).toBeGreaterThanOrEqual(1);
        expect(cb.length).toBeLessThanOrEqual(2000);
      }
    }
  });
});
