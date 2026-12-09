// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mapRpcError } from "@/lib/admin/errors";
import {
  parsePage,
  pickOne,
  resolveReportSchema,
  setContentStatusSchema,
  setInboxStatusSchema,
  setPinnedSchema,
} from "@/lib/admin/schemas";

describe("처분 입력 스키마", () => {
  it("사유는 앞뒤 공백을 걷고 2~500자만 허용한다", () => {
    const base = { targetType: "post", id: 1, status: "hidden" };
    expect(setContentStatusSchema.safeParse({ ...base, reason: "  스팸  " }).data?.reason).toBe("스팸");
    expect(setContentStatusSchema.safeParse({ ...base, reason: "가" }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...base, reason: "   " }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...base, reason: "가".repeat(501) }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...base, reason: "가".repeat(500) }).success).toBe(true);
  });

  it("알 수 없는 상태·대상 종류·id는 거부한다", () => {
    const ok = { targetType: "post", id: 3, status: "hidden", reason: "사유" };
    expect(setContentStatusSchema.safeParse({ ...ok, status: "purged" }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...ok, targetType: "user" }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...ok, id: 0 }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...ok, id: -4 }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...ok, id: 1.5 }).success).toBe(false);
    expect(setContentStatusSchema.safeParse({ ...ok, id: "abc" }).success).toBe(false);
  });

  it("고정 변경은 불리언 pinned를 요구한다", () => {
    expect(setPinnedSchema.safeParse({ id: 1, pinned: true, reason: "공지" }).success).toBe(true);
    expect(setPinnedSchema.safeParse({ id: 1, pinned: "yes", reason: "공지" }).success).toBe(false);
  });

  it("신고 처리는 resolved·dismissed만 허용한다", () => {
    const ok = { targetType: "comment", id: 5, resolution: "dismissed", note: "위반 아님" };
    expect(resolveReportSchema.safeParse(ok).success).toBe(true);
    expect(resolveReportSchema.safeParse({ ...ok, resolution: "open" }).success).toBe(false);
  });

  it("수신함 상태는 종류마다 허용값이 다르다", () => {
    const ok = (kind: string, status: string) => setInboxStatusSchema.safeParse({ kind, id: 1, status }).success;
    expect(ok("error_report", "fixed")).toBe(true);
    expect(ok("error_report", "planned")).toBe(false);
    expect(ok("course_request", "planned")).toBe(true);
    expect(ok("course_request", "spam")).toBe(false);
    expect(ok("contact", "spam")).toBe(true);
    expect(ok("contact", "fixed")).toBe(false);
    expect(ok("unknown", "new")).toBe(false);
  });

  it("수신함 메모는 500자까지", () => {
    const base = { kind: "contact", id: 1, status: "done" };
    expect(setInboxStatusSchema.safeParse({ ...base, note: "가".repeat(500) }).success).toBe(true);
    expect(setInboxStatusSchema.safeParse({ ...base, note: "가".repeat(501) }).success).toBe(false);
  });
});

describe("URL 쿼리 보조", () => {
  it("parsePage는 1 이상 정수만 받고 나머지는 1", () => {
    expect(parsePage("3")).toBe(3);
    for (const v of [undefined, "0", "-2", "1.5", "abc", "99999"]) expect(parsePage(v)).toBe(1);
  });

  it("pickOne은 허용 목록 밖이면 기본값", () => {
    expect(pickOne("closed", ["open", "closed"] as const, "open")).toBe("closed");
    expect(pickOne("x", ["open", "closed"] as const, "open")).toBe("open");
    expect(pickOne(undefined, ["open", "closed"] as const, "open")).toBe("open");
  });
});

describe("mapRpcError", () => {
  it("DB 오류를 고정 문구로 바꾸고 원문은 숨긴다", () => {
    const forbidden = mapRpcError({ code: "42501", message: "forbidden: secret detail" });
    expect(forbidden).toEqual({ ok: false, message: expect.stringContaining("권한") });
    expect(JSON.stringify(forbidden)).not.toContain("secret");
    expect(mapRpcError({ code: "P0002", message: "not_found" })).toMatchObject({ ok: false });
    expect(mapRpcError({ message: "invalid_reason" })).toMatchObject({ message: expect.stringContaining("사유") });
    expect(mapRpcError({ message: "boom internal" })).toMatchObject({ ok: false, message: expect.stringContaining("처리하지 못했어요") });
  });
});
