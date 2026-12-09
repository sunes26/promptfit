import { describe, expect, it } from "vitest";
import { failure, mapDbError, mapDeleteError } from "./action-errors";

describe("failure", () => {
  it("기본 문구를 채운다", () => {
    expect(failure("login")).toEqual({ ok: false, error: "login", message: expect.stringContaining("로그인") });
    expect(failure("unavailable").message).toContain("쓸 수 없어요");
  });

  it("직접 준 문구와 필드 오류를 그대로 담는다", () => {
    expect(failure("invalid", "제목 오류", { title: "짧아요" })).toEqual({
      ok: false,
      error: "invalid",
      message: "제목 오류",
      fieldErrors: { title: "짧아요" },
    });
  });
});

describe("mapDbError", () => {
  it.each([
    ["board_rate_limit_post", "post", "5분에 3개"],
    ["board_rate_limit_comment", "comment", "1분 뒤"],
    ["board_too_many_links", "post", "링크는 글 하나에 3개"],
    ["board_duplicate_post", "post", "같은 내용"],
    ["board_invalid_parent", "comment", "답글을 달 수 없는"],
    ["board_rate_limit_engagement", "like", "1분 뒤"],
    ["board_rate_limit_report", "report", "1시간 뒤"],
    ["board_report_target_missing", "report", "찾을 수 없어요"],
    ["nickname_change_too_soon", "post", "닉네임"],
  ] as const)("트리거 오류 %s 를 안내 문구로 바꾼다", (marker, kind, expected) => {
    const result = mapDbError({ code: "P0001", message: marker }, kind);
    expect(result.ok).toBe(false);
    expect(result.message).toContain(expected);
    expect(result.message).not.toContain(marker);
  });

  it("중복 신고(23505)는 글/댓글에 맞게 안내한다", () => {
    expect(mapDbError({ code: "23505", message: "duplicate key" }, "report", "post").message).toBe(
      "이미 신고한 글이에요.",
    );
    expect(mapDbError({ code: "23505", message: "duplicate key" }, "report", "comment").message).toBe(
      "이미 신고한 댓글이에요.",
    );
  });

  it("RLS 거부는 이메일 인증 안내로 바꾼다", () => {
    const byCode = mapDbError({ code: "42501", message: "x" }, "post");
    const byText = mapDbError({ message: 'new row violates row-level security policy for table "board_posts"' }, "post");
    expect(byCode.message).toContain("이메일 인증");
    expect(byText.message).toContain("이메일 인증");
  });

  it("만료된 세션은 login 오류다", () => {
    expect(mapDbError({ code: "PGRST301", message: "JWT expired" }, "comment").error).toBe("login");
  });

  it("외래키 위반은 대상이 없다고 안내한다", () => {
    expect(mapDbError({ code: "23503", message: "fk" }, "like").message).toContain("찾을 수 없어요");
  });

  it("알 수 없는 오류는 원문을 감춘다", () => {
    const result = mapDbError({ code: "XX000", message: 'relation "board_posts" secret detail' }, "post");
    expect(result).toEqual({ ok: false, error: "failed", message: expect.stringContaining("처리하지 못했어요") });
    expect(result.message).not.toContain("board_posts");
  });

  it("code/message가 비어 있어도 던지지 않는다", () => {
    expect(mapDbError({}, "scrap").error).toBe("failed");
  });
});

describe("mapDeleteError", () => {
  it.each([
    ["post", "board_not_found", "글을 찾을 수 없어요."],
    ["comment", "board_not_found", "댓글을 찾을 수 없어요."],
    ["post", "board_not_owner", "내 글만 삭제할 수 있어요."],
    ["comment", "board_not_owner", "내 댓글만 삭제할 수 있어요."],
    ["post", "board_already_deleted", "이미 삭제된 글이에요."],
    ["comment", "board_already_deleted", "이미 삭제된 댓글이에요."],
  ] as const)("%s 삭제의 %s 를 한국어로 바꾼다", (target, marker, expected) => {
    const result = mapDeleteError({ code: "P0001", message: marker }, target);
    expect(result).toEqual({ ok: false, error: "failed", message: expected });
  });

  it("board_login_required 는 login 오류다", () => {
    const result = mapDeleteError({ code: "P0001", message: "board_login_required" }, "post");
    expect(result.error).toBe("login");
    expect(result.message).toContain("로그인");
    expect(result.message).not.toContain("board_");
  });

  it("board_email_unconfirmed 는 이메일 인증 안내다", () => {
    const result = mapDeleteError({ code: "P0001", message: "board_email_unconfirmed" }, "comment");
    expect(result.message).toContain("이메일 인증");
    expect(result.message).not.toContain("board_");
  });

  it("알 수 없는 오류는 원문을 감춘다", () => {
    const result = mapDeleteError({ code: "XX000", message: "function delete_own_post secret" }, "post");
    expect(result).toEqual({ ok: false, error: "failed", message: expect.stringContaining("처리하지 못했어요") });
    expect(result.message).not.toContain("delete_own_post");
  });

  it("세션 만료는 login 으로 처리한다", () => {
    expect(mapDeleteError({ code: "PGRST301", message: "JWT expired" }, "post").error).toBe("login");
  });

  it("message가 비어 있어도 던지지 않는다", () => {
    expect(mapDeleteError({}, "comment").error).toBe("failed");
  });
});
