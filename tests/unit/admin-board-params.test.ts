import { describe, expect, it } from "vitest";
import { parseBoardAdminQuery, queryParams, toRpcStatus, withChange } from "@/components/admin/board/params";

describe("parseBoardAdminQuery", () => {
  it("기본값", () => {
    expect(parseBoardAdminQuery({})).toEqual({ tab: "post", status: "all", category: "all", q: "", reported: false, page: 1 });
  });
  it("알 수 없는 값은 기본값으로", () => {
    const q = parseBoardAdminQuery({ tab: "x", status: "zzz", category: "hack", page: "-3", reported: "yes" });
    expect(q).toMatchObject({ tab: "post", status: "all", category: "all", page: 1, reported: false });
  });
  it("정상 값과 검색어 50자 자름", () => {
    const q = parseBoardAdminQuery({ tab: "post", status: "hidden", category: "notice", q: ` ${"가".repeat(80)} `, reported: "1", page: "3" });
    expect(q.status).toBe("hidden");
    expect(q.category).toBe("notice");
    expect(q.q).toHaveLength(50);
    expect(q.reported).toBe(true);
    expect(q.page).toBe(3);
  });
  it("댓글 탭은 분류를 무시", () => {
    expect(parseBoardAdminQuery({ tab: "comment", category: "tips" }).category).toBe("all");
  });
  it("배열 값은 첫 값", () => {
    expect(parseBoardAdminQuery({ status: ["deleted", "hidden"] }).status).toBe("deleted");
  });
});

describe("helpers", () => {
  it("toRpcStatus", () => {
    expect(toRpcStatus("all")).toBeNull();
    expect(toRpcStatus("hidden")).toBe("hidden");
  });
  it("queryParams는 기본값을 뺀다 / withChange는 1페이지로", () => {
    const base = parseBoardAdminQuery({ status: "hidden", page: "4" });
    expect(queryParams(base)).toMatchObject({ status: "hidden", page: 4, tab: undefined });
    expect(withChange(base, { reported: true })).toMatchObject({ reported: "1", page: undefined });
  });
});
