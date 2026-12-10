import { describe, expect, it } from "vitest";
import {
  mapCommentRows,
  mapPostRow,
  mapPostRows,
  splitParagraphs,
  toKstMinute,
  type CommentRowWithAuthor,
  type PostRowWithAuthor,
} from "./mappers";

const postRow = (over: Partial<PostRowWithAuthor> = {}): PostRowWithAuthor => ({
  id: 7,
  author_id: "user-a",
  category: "question",
  title: "프롬프트가 자꾸 길어져요",
  body: "첫 문단입니다.\n\n둘째 문단입니다.\n",
  prompt_block: null,
  pinned: false,
  views: 120,
  likes_count: 4,
  comment_count: 2,
  status: "visible",
  created_at: "2026-12-09T00:41:00.123456+00:00",
  updated_at: "2026-12-09T00:41:00+00:00",
  edited_at: null,
  author: { nickname: "하늘" },
  ...over,
});

const commentRow = (over: Partial<CommentRowWithAuthor> = {}): CommentRowWithAuthor => ({
  id: 11,
  post_id: 7,
  author_id: "user-b",
  parent_id: null,
  body: "저도 그랬어요",
  likes_count: 3,
  status: "visible",
  created_at: "2026-12-09T01:00:00+00:00",
  author: { nickname: "바다" },
  ...over,
});

describe("toKstMinute", () => {
  it("UTC 시각을 KST(+9)로 바꿔 분까지만 남긴다", () => {
    expect(toKstMinute("2026-12-09T00:41:00.123456+00:00")).toBe("2026-12-09T09:41");
  });

  it("날짜가 넘어가는 경우도 맞게 계산한다", () => {
    expect(toKstMinute("2026-12-08T15:00:00Z")).toBe("2026-12-09T00:00");
  });

  it("이미 +09:00 오프셋이 붙어 있어도 같은 순간을 KST로 표기한다", () => {
    expect(toKstMinute("2026-12-09T09:41:00+09:00")).toBe("2026-12-09T09:41");
  });

  it("해석할 수 없는 값이면 오류를 던진다", () => {
    expect(() => toKstMinute("어제")).toThrow();
  });
});

describe("splitParagraphs", () => {
  it("줄바꿈으로 나누고 빈 줄과 앞뒤 공백을 버린다", () => {
    expect(splitParagraphs("가\n\n  나  \r\n다\n")).toEqual(["가", "나", "다"]);
  });

  it("비어 있어도 최소 한 문단을 보장한다", () => {
    expect(splitParagraphs("  \n ")).toEqual([""]);
  });
});

describe("mapPostRow", () => {
  it("행을 BoardPost로 바꾼다", () => {
    const post = mapPostRow(postRow());
    expect(post).toMatchObject({
      id: 7,
      category: "question",
      title: "프롬프트가 자꾸 길어져요",
      author: "하늘",
      postedAt: "2026-12-09T09:41",
      views: 120,
      likes: 4,
      commentCount: 2,
      body: ["첫 문단입니다.", "둘째 문단입니다."],
      comments: [],
    });
    expect(post?.promptBlock).toBeUndefined();
  });

  it("prompt_block이 있으면 promptBlock으로 옮긴다", () => {
    expect(mapPostRow(postRow({ prompt_block: "너는 편집자야" }))?.promptBlock).toBe("너는 편집자야");
  });

  it("탈퇴 처리된 닉네임은 '탈퇴한 회원'으로 보여 준다", () => {
    expect(mapPostRow(postRow({ author: { nickname: "탈퇴한회원a1b2c3" } }))?.author).toBe("탈퇴한 회원");
  });

  describe("운영진 배지(isStaff)", () => {
    it("서버가 준 is_staff=true면 운영진", () => {
      expect(mapPostRow(postRow({ author: { nickname: "하늘", is_staff: true } }))?.isStaff).toBe(true);
    });

    it("is_staff가 false·없음·null이면 운영진 아님", () => {
      expect(mapPostRow(postRow({ author: { nickname: "하늘", is_staff: false } }))?.isStaff).toBe(false);
      expect(mapPostRow(postRow({ author: { nickname: "하늘" } }))?.isStaff).toBe(false);
      expect(mapPostRow(postRow({ author: { nickname: "하늘", is_staff: null } }))?.isStaff).toBe(false);
      expect(mapPostRow(postRow({ author: null }))?.isStaff).toBe(false);
    });

    it("닉네임이 운영진처럼 보여도 서버 값이 없으면 배지 없음(사칭 방지)", () => {
      for (const nickname of ["운영자", "프롬핏 운영팀", "관리자", "admin"]) {
        expect(mapPostRow(postRow({ author: { nickname } }))?.isStaff).toBe(false);
      }
    });

    it("탈퇴 회원으로 보이면 is_staff가 true여도 배지 없음", () => {
      const post = mapPostRow(postRow({ author: { nickname: "탈퇴한회원a1b2c3", is_staff: true } }));
      expect(post?.author).toBe("탈퇴한 회원");
      expect(post?.isStaff).toBe(false);
    });

    it("댓글에도 같은 규칙으로 붙는다", () => {
      const [staff, member] = mapCommentRows(
        [
          commentRow({ id: 11, author: { nickname: "운영", is_staff: true } }),
          commentRow({ id: 12, author: { nickname: "운영자", is_staff: false } }),
        ],
        "user-a",
      );
      expect(staff.isStaff).toBe(true);
      expect(member.isStaff).toBe(false);
    });
  });

  it("작성자 프로필이 없으면 '탈퇴한 회원'으로 둔다", () => {
    expect(mapPostRow(postRow({ author: null }))?.author).toBe("탈퇴한 회원");
  });

  it("조인 결과가 배열로 와도 첫 번째 닉네임을 쓴다", () => {
    const row = { ...postRow(), author: [{ nickname: "구름" }] } as unknown as PostRowWithAuthor;
    expect(mapPostRow(row)?.author).toBe("구름");
  });

  it("공지 분류를 받아들인다", () => {
    expect(mapPostRow(postRow({ category: "notice" }))?.category).toBe("notice");
  });

  it("알 수 없는 분류면 undefined", () => {
    expect(mapPostRow(postRow({ category: "ads" }))).toBeUndefined();
  });

  it("시각이 깨진 행도 undefined", () => {
    expect(mapPostRow(postRow({ created_at: "깨짐" }))).toBeUndefined();
  });

  it("결과는 동결된다", () => {
    const post = mapPostRow(postRow());
    expect(Object.isFrozen(post)).toBe(true);
    expect(Object.isFrozen(post?.body)).toBe(true);
  });

  it("댓글을 함께 받으면 글쓴이 댓글 표시와 replyTo를 채운다", () => {
    const post = mapPostRow(postRow(), [
      commentRow(),
      commentRow({ id: 12, author_id: "user-a", parent_id: 11, author: { nickname: "하늘" } }),
    ]);
    expect(post?.comments).toEqual([
      {
        id: 11,
        author: "바다",
        isPostAuthor: false,
        isStaff: false,
        postedAt: "2026-12-09T10:00",
        body: ["저도 그랬어요"],
        likes: 3,
        authorId: "user-b",
      },
      {
        id: 12,
        author: "하늘",
        isPostAuthor: true,
        isStaff: false,
        postedAt: "2026-12-09T10:00",
        body: ["저도 그랬어요"],
        likes: 3,
        replyTo: 11,
        authorId: "user-a",
      },
    ]);
  });

  it("edited_at이 있으면 KST 분 단위 editedAt으로, 없으면 비운다", () => {
    expect(mapPostRow(postRow())?.editedAt).toBeUndefined();
    expect(mapPostRow(postRow({ edited_at: "2026-12-09T03:05:30+00:00" }))?.editedAt).toBe("2026-12-09T12:05");
  });

  it("작성자 id를 글에 싣는다('내 글' 판정용)", () => {
    expect(mapPostRow(postRow())?.authorId).toBe("user-a");
  });
});

describe("mapCommentRows", () => {
  it("탈퇴한 회원 댓글은 기본 닉네임으로 둔다", () => {
    expect(mapCommentRows([commentRow({ author: null })], "user-a")[0]?.author).toBe("탈퇴한 회원");
  });

  it("깨진 행은 건너뛰고 나머지를 돌려준다", () => {
    const rows = [commentRow({ created_at: "깨짐" }), commentRow({ id: 13 })];
    expect(mapCommentRows(rows, "user-a").map((c) => c.id)).toEqual([13]);
  });
});

describe("mapPostRows", () => {
  it("유효하지 않은 행만 버린다", () => {
    const posts = mapPostRows([postRow({ id: 1 }), postRow({ id: 2, category: "x" }), postRow({ id: 3 })]);
    expect(posts.map((p) => p.id)).toEqual([1, 3]);
  });
});
