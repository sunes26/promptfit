import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
const db = vi.hoisted(() => ({
  select: vi.fn(),
  update: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/me/settings" }));
vi.mock("@/lib/me/useAccount", () => ({
  loadBrowserClient: async () => ({
    rpc: (name: string) => db.select(name),
    from: () => ({
      update: (v: unknown) => ({ eq: () => db.update(v) }),
    }),
    auth: { signOut: db.signOut },
  }),
}));

import { NotificationsCard } from "./NotificationsCard";
import { WithdrawCard } from "./WithdrawCard";

beforeEach(() => {
  router.replace.mockReset();
  router.refresh.mockReset();
  db.select.mockReset().mockResolvedValue({
    data: [{ nickname: "닉", nickname_changed_at: null, notify_news: true, notify_content: false, notify_comment: false }],
    error: null,
  });
  db.update.mockReset().mockResolvedValue({ error: null });
  db.signOut.mockReset().mockResolvedValue({});
  vi.stubGlobal("fetch", vi.fn());
});

describe("NotificationsCard", () => {
  it("저장된 값대로 스위치를 보여 준다", async () => {
    render(<NotificationsCard userId="u1" />);
    const news = await screen.findByRole("switch", { name: "뉴스 브리핑 메일" });
    await waitFor(() => expect(news).toBeEnabled());
    expect(news).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("switch", { name: "새 코스·가이드 알림" })).toHaveAttribute("aria-checked", "false");
  });

  it("누르면 바로 저장한다", async () => {
    const user = userEvent.setup();
    render(<NotificationsCard userId="u1" />);
    const comment = await screen.findByRole("switch", { name: "내 글에 댓글이 달리면" });
    await waitFor(() => expect(comment).toBeEnabled());
    await user.click(comment);
    expect(db.update).toHaveBeenCalledWith({ notify_comment: true });
    expect(comment).toHaveAttribute("aria-checked", "true");
  });

  it("저장에 실패하면 되돌리고 안내한다", async () => {
    const user = userEvent.setup();
    db.update.mockResolvedValue({ error: { message: "fail" } });
    render(<NotificationsCard userId="u1" />);
    const comment = await screen.findByRole("switch", { name: "내 글에 댓글이 달리면" });
    await waitFor(() => expect(comment).toBeEnabled());
    await user.click(comment);
    expect(await screen.findByText(/저장하지 못했어요/)).toBeInTheDocument();
    expect(comment).toHaveAttribute("aria-checked", "false");
  });

  it("열이 아직 없는 DB에서는 준비 중 안내만 보여 준다", async () => {
    db.select.mockResolvedValue({ data: null, error: { message: "column does not exist" } });
    render(<NotificationsCard userId="u1" />);
    expect(await screen.findByText(/곧 열려요/)).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});

describe("WithdrawCard", () => {
  async function openDialog(user: ReturnType<typeof userEvent.setup>): Promise<void> {
    await user.click(screen.getByRole("button", { name: "회원 탈퇴" }));
  }

  it("확인 글자를 입력하기 전에는 탈퇴하기가 눌리지 않는다", async () => {
    const user = userEvent.setup();
    render(<WithdrawCard />);
    await openDialog(user);
    const submit = await screen.findByRole("button", { name: "탈퇴하기" });
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText(/탈퇴.*입력/), "탈퇴");
    expect(submit).toBeEnabled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("탈퇴하면 요청을 보내고 로그아웃한 뒤 처음 화면으로 간다", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }));
    render(<WithdrawCard />);
    await openDialog(user);
    await user.type(await screen.findByLabelText(/탈퇴.*입력/), "탈퇴");
    await user.click(screen.getByRole("button", { name: "탈퇴하기" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(fetch).toHaveBeenCalledWith(
      "/api/account/withdraw",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ confirm: "탈퇴" }) }),
    );
    expect(db.signOut).toHaveBeenCalled();
  });

  it("서버가 거절하면 이유를 보여 주고 화면을 옮기지 않는다", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ success: false, error: { message: "지금은 탈퇴를 처리할 수 없어요." } }), { status: 503 }),
    );
    render(<WithdrawCard />);
    await openDialog(user);
    await user.type(await screen.findByLabelText(/탈퇴.*입력/), "탈퇴");
    await user.click(screen.getByRole("button", { name: "탈퇴하기" }));
    expect(await screen.findByText("지금은 탈퇴를 처리할 수 없어요.")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
    expect(db.signOut).not.toHaveBeenCalled();
  });

  it("최근 로그인이 아니라고 하면 재로그인 안내와 로그인 링크를 보여 주고 탈퇴하기를 숨긴다", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { message: "다시 로그인해 주세요.", code: "reauth_required" } }),
        { status: 403 },
      ),
    );
    render(<WithdrawCard />);
    await openDialog(user);
    await user.type(await screen.findByLabelText(/탈퇴.*입력/), "탈퇴");
    await user.click(screen.getByRole("button", { name: "탈퇴하기" }));
    expect(await screen.findByText("다시 로그인이 필요해요")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "다시 로그인하기" });
    expect(link).toHaveAttribute("href", "/login?next=%2Fme%2Fsettings");
    expect(screen.queryByRole("button", { name: "탈퇴하기" })).not.toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
    expect(db.signOut).not.toHaveBeenCalled();
  });

  it("재로그인 안내 뒤 닫았다 다시 열면 처음 상태로 돌아간다", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ success: false, error: { message: "x", code: "reauth_required" } }), { status: 403 }),
    );
    render(<WithdrawCard />);
    await openDialog(user);
    await user.type(await screen.findByLabelText(/탈퇴.*입력/), "탈퇴");
    await user.click(screen.getByRole("button", { name: "탈퇴하기" }));
    await screen.findByText("다시 로그인이 필요해요");
    await user.click(screen.getByRole("button", { name: "취소" }));
    await openDialog(user);
    expect(await screen.findByRole("button", { name: "탈퇴하기" })).toBeDisabled();
    expect(screen.queryByText("다시 로그인이 필요해요")).not.toBeInTheDocument();
  });
});
