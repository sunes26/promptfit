import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/admin/actions/moderation", () => ({
  setContentStatusAction: vi.fn(),
  resolveReportAction: vi.fn(),
}));

import { ReportActions } from "./ReportActions";

const names = () => screen.getAllByRole("button").map((b) => b.textContent);

describe("ReportActions", () => {
  it("삭제된 글: 복구·기각", () => {
    render(<ReportActions targetType="post" id={1} status="deleted" autoHidden={false} authorDeleted={false} />);
    expect(names()).toEqual(["복구", "기각"]);
  });

  it("작성자가 직접 삭제한 글: 복구 버튼 없이 안내와 기각만", () => {
    render(<ReportActions targetType="post" id={1} status="deleted" autoHidden={false} authorDeleted />);
    expect(names()).toEqual(["기각"]);
    expect(screen.getByText(/작성자가 직접 삭제/)).toBeInTheDocument();
  });
});
