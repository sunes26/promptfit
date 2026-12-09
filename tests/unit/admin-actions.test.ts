// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const resolveStaff = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/lib/admin/guard", () => ({ resolveStaff: () => resolveStaff() }));

import { setInboxStatusAction } from "@/lib/admin/actions/inbox";
import {
  resolveReportAction,
  setContentStatusAction,
  setPostPinnedAction,
} from "@/lib/admin/actions/moderation";

beforeEach(() => {
  rpc.mockReset().mockResolvedValue({ error: null });
  resolveStaff.mockReset().mockResolvedValue({ supabase: { rpc }, userId: "u1", role: "moderator", nickname: "x" });
});

describe("setContentStatusAction", () => {
  const ok = { targetType: "post", id: 7, status: "hidden", reason: "스팸 광고" };

  it("글은 admin_set_post_status를 부른다", async () => {
    expect(await setContentStatusAction(ok)).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("admin_set_post_status", { p_post_id: 7, p_status: "hidden", p_reason: "스팸 광고" });
  });

  it("댓글은 admin_set_comment_status를 부른다", async () => {
    await setContentStatusAction({ ...ok, targetType: "comment" });
    expect(rpc).toHaveBeenCalledWith("admin_set_comment_status", expect.objectContaining({ p_comment_id: 7 }));
  });

  it("운영자가 아니면 DB를 건드리지 않고 거부한다", async () => {
    resolveStaff.mockResolvedValue(null);
    const res = await setContentStatusAction(ok);
    expect(res.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("사유 없는 입력은 검증에서 막는다(권한 확인 전)", async () => {
    const res = await setContentStatusAction({ ...ok, reason: "" });
    expect(res.ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
    expect(resolveStaff).not.toHaveBeenCalled();
  });

  it("DB 오류는 고정 문구로 바꾸고 원문을 노출하지 않는다", async () => {
    rpc.mockResolvedValue({ error: { code: "XX000", message: "relation secret_table failed" } });
    const res = await setContentStatusAction(ok);
    expect(res.ok).toBe(false);
    expect(JSON.stringify(res)).not.toContain("secret_table");
  });
});

describe("나머지 액션", () => {
  it("고정 변경", async () => {
    await setPostPinnedAction({ id: 3, pinned: true, reason: "공지 고정" });
    expect(rpc).toHaveBeenCalledWith("admin_set_post_pinned", { p_post_id: 3, p_pinned: true, p_reason: "공지 고정" });
  });

  it("신고 기각", async () => {
    await resolveReportAction({ targetType: "comment", id: 9, resolution: "dismissed", note: "위반 아님" });
    expect(rpc).toHaveBeenCalledWith("admin_resolve_report", {
      p_target_type: "comment",
      p_target_id: 9,
      p_resolution: "dismissed",
      p_note: "위반 아님",
    });
  });

  it("수신함 상태 변경은 종류별 허용값만", async () => {
    expect((await setInboxStatusAction({ kind: "contact", id: 1, status: "fixed" })).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
    expect((await setInboxStatusAction({ kind: "contact", id: 1, status: "done" })).ok).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("운영자 아니면 모두 거부", async () => {
    resolveStaff.mockResolvedValue(null);
    expect((await setPostPinnedAction({ id: 3, pinned: true, reason: "공지 고정" })).ok).toBe(false);
    expect((await resolveReportAction({ targetType: "post", id: 1, resolution: "resolved", note: "" })).ok).toBe(false);
    expect((await setInboxStatusAction({ kind: "contact", id: 1, status: "done" })).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});
