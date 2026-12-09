import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reportAction } from "@/app/board/actions";
import { ReportButton } from "./ReportButton";

vi.mock("@/app/board/actions", () => ({ reportAction: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/board/7" }));

const report = vi.mocked(reportAction);

beforeEach(() => {
  report.mockReset();
});
afterEach(cleanup);

describe("ReportButton", () => {
  it("비로그인이면 펼쳐도 신고 폼 없이 로그인 안내만 보인다", () => {
    render(<ReportButton targetType="post" targetId={7} loggedIn={false} />);
    fireEvent.click(screen.getByRole("button", { name: "글 신고" }));
    expect(screen.getByText(/로그인하면 신고할 수 있어요/)).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(report).not.toHaveBeenCalled();
  });

  it("사유를 고르고 확인 버튼을 눌러야 접수한다", async () => {
    report.mockResolvedValue({ ok: true });
    render(<ReportButton targetType="comment" targetId={5} loggedIn />);
    fireEvent.click(screen.getByRole("button", { name: "댓글 신고" }));
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(report).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("radio", { name: "스팸·광고" }));
    fireEvent.change(screen.getByLabelText(/자세한 내용/), { target: { value: " 광고예요 " } });
    fireEvent.click(screen.getByRole("button", { name: "신고하기" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("신고가 접수됐어요"));
    expect(report).toHaveBeenCalledWith({ targetType: "comment", targetId: 5, reason: "spam", detail: "광고예요" });
  });

  it("사유 없이 누르면 안내하고 서버를 부르지 않는다", () => {
    render(<ReportButton targetType="post" targetId={7} loggedIn />);
    fireEvent.click(screen.getByRole("button", { name: "글 신고" }));
    fireEvent.click(screen.getByRole("button", { name: "신고하기" }));
    expect(screen.getByText("신고 사유를 골라 주세요.")).toBeInTheDocument();
    expect(report).not.toHaveBeenCalled();
  });

  it("중복 신고 같은 서버 메시지를 그대로 보이고 다시 시도할 수 있다", async () => {
    report.mockResolvedValue({ ok: false, error: "failed", message: "이미 신고한 글이에요." });
    render(<ReportButton targetType="post" targetId={7} loggedIn />);
    fireEvent.click(screen.getByRole("button", { name: "글 신고" }));
    fireEvent.click(screen.getByRole("radio", { name: "기타" }));
    fireEvent.click(screen.getByRole("button", { name: "신고하기" }));
    expect(await screen.findByText("이미 신고한 글이에요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "신고하기" })).toBeEnabled();
  });

  it("취소하면 닫힌다", () => {
    render(<ReportButton targetType="post" targetId={7} loggedIn />);
    fireEvent.click(screen.getByRole("button", { name: "글 신고" }));
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });
});
