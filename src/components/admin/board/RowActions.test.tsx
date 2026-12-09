import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/admin/actions/moderation", () => ({
  setContentStatusAction: vi.fn(),
  setPostPinnedAction: vi.fn(),
}));

import { RowActions } from "./RowActions";

const names = () => screen.getAllByRole("button").map((b) => b.textContent);

describe("RowActions", () => {
  it("공개 글: 숨김·삭제·고정", () => {
    render(<RowActions targetType="post" id={1} status="visible" pinned={false} />);
    expect(names()).toEqual(["숨김", "삭제", "고정"]);
  });
  it("고정된 숨김 글: 복구·고정 해제", () => {
    render(<RowActions targetType="post" id={1} status="hidden" pinned />);
    expect(names()).toEqual(["복구", "고정 해제"]);
  });
  it("삭제된 댓글: 복구만", () => {
    render(<RowActions targetType="comment" id={2} status="deleted" />);
    expect(names()).toEqual(["복구"]);
  });
  it("작성자가 삭제한 글: 복구 대신 표시만", () => {
    render(<RowActions targetType="post" id={3} status="deleted" pinned={false} authorDeleted />);
    expect(screen.queryByRole("button", { name: "복구" })).not.toBeInTheDocument();
    expect(screen.getByText("작성자 삭제")).toBeInTheDocument();
  });
});
