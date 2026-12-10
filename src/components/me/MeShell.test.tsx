import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Account, AccountState } from "@/lib/me/account";

const nav = vi.hoisted(() => ({ pathname: "/me" }));
const account = vi.hoisted(() => ({ state: { status: "loading" } as AccountState }));
const supabase = vi.hoisted(() => ({
  update: vi.fn(),
  updateUser: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/me/useAccount", () => ({
  useAccount: () => ({ state: account.state, reload: vi.fn(), patch: vi.fn() }),
  loadBrowserClient: async () => ({
    rpc: async () => ({ data: [], error: null }),
    from: () => ({
      update: (v: unknown) => ({ eq: () => supabase.update(v) }),
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
    }),
    auth: { updateUser: supabase.updateUser },
  }),
}));

import { MeShell, avatarInitial } from "./MeShell";
import { activeTabHref } from "./MeTabs";
import { SettingsPanel } from "./settings/SettingsPanel";
import { AccountProvider } from "./AccountProvider";

const MEMBER: Account = {
  id: "u1",
  email: "user@example.com",
  nickname: "프롬핏러",
  nicknameChangedAt: null,
  joinedAt: "2026-11-02T00:00:00Z",
  providers: ["google"],
};

function setAccount(overrides: Partial<Account> = {}): void {
  account.state = { status: "member", account: { ...MEMBER, ...overrides } };
}

beforeEach(() => {
  nav.pathname = "/me";
  account.state = { status: "guest" };
  supabase.update.mockReset().mockResolvedValue({ error: null });
  supabase.updateUser.mockReset().mockResolvedValue({ error: null });
});

describe("activeTabHref / avatarInitial", () => {
  it("경로로 현재 탭을 고른다", () => {
    expect(activeTabHref("/me")).toBe("/me");
    expect(activeTabHref("/me/activity")).toBe("/me/activity");
    expect(activeTabHref("/me/settings/")).toBe("/me/settings");
  });

  it("닉네임 첫 글자를 코드 포인트 기준으로 자른다", () => {
    expect(avatarInitial("프롬핏러")).toBe("프");
    expect(avatarInitial("😀웃음")).toBe("😀");
    expect(avatarInitial("  ")).toBe("?");
  });
});

describe("MeShell", () => {
  it("로그인하지 않았으면 예전 '내 학습' 머리글만 보이고 탭은 없다", () => {
    render(<MeShell>본문</MeShell>);
    expect(screen.getByRole("heading", { level: 1, name: "내 학습" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "내 정보" })).not.toBeInTheDocument();
  });

  it("비로그인이어도 /me/activity에서는 '내 활동' 머리글만 보이고 학습 요약은 없다", () => {
    nav.pathname = "/me/activity";
    render(<MeShell>본문</MeShell>);
    expect(screen.getByRole("heading", { level: 1, name: "내 활동" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: "내 학습" })).not.toBeInTheDocument();
    nav.pathname = "/me";
  });

  it("로그인했으면 프로필과 세 탭이 보이고 현재 탭이 표시된다", () => {
    setAccount();
    nav.pathname = "/me/activity";
    render(<MeShell>본문</MeShell>);
    expect(screen.getByRole("heading", { level: 1, name: "프롬핏러" })).toBeInTheDocument();
    expect(screen.getByText("2026.11.02 가입 · Google 계정으로 로그인 중")).toBeInTheDocument();
    const tabs = screen.getByRole("navigation", { name: "내 정보" });
    expect(tabs.querySelectorAll("a")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "활동" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "학습" })).not.toHaveAttribute("aria-current");
  });
});

describe("SettingsPanel", () => {
  const renderPanel = () =>
    render(
      <AccountProvider>
        <SettingsPanel />
      </AccountProvider>,
    );

  it("비로그인이면 로그인 안내를 보여 준다", () => {
    renderPanel();
    expect(screen.getByText("로그인하면 설정을 볼 수 있어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login?next=%2Fme");
  });

  it("소셜 로그인 계정에는 비밀번호 변경이 없다", () => {
    setAccount({ providers: ["google"] });
    renderPanel();
    expect(screen.getByText("user@example.com")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "비밀번호 변경" })).not.toBeInTheDocument();
  });

  it("이메일 가입 계정에는 비밀번호 변경이 있다", () => {
    setAccount({ providers: ["email"] });
    renderPanel();
    expect(screen.getByRole("button", { name: "비밀번호 변경" })).toBeInTheDocument();
  });

  it("30일이 지나지 않았으면 닉네임을 바꿀 수 없다", () => {
    setAccount({ nicknameChangedAt: new Date().toISOString() });
    renderPanel();
    expect(screen.getByLabelText("닉네임")).toBeDisabled();
    expect(screen.getByRole("button", { name: "변경" })).toBeDisabled();
  });

  it("닉네임을 바꾸면 저장하고 완료 안내를 보여 준다", async () => {
    const user = userEvent.setup();
    setAccount();
    renderPanel();
    const input = screen.getByLabelText("닉네임");
    await user.clear(input);
    await user.type(input, "새이름");
    await user.click(screen.getByRole("button", { name: "변경" }));
    expect(supabase.update).toHaveBeenCalledWith({ nickname: "새이름" });
    expect(await screen.findByText("닉네임을 바꿨어요.")).toBeInTheDocument();
  });

  it("이미 쓰는 닉네임이면 읽을 수 있는 오류를 보여 준다", async () => {
    const user = userEvent.setup();
    supabase.update.mockResolvedValue({ error: { code: "23505", message: "duplicate key" } });
    setAccount();
    renderPanel();
    const input = screen.getByLabelText("닉네임");
    await user.clear(input);
    await user.type(input, "중복이름");
    await user.click(screen.getByRole("button", { name: "변경" }));
    expect(await screen.findByText(/이미 다른 분이 쓰는 닉네임/)).toBeInTheDocument();
  });

  it("너무 짧은 닉네임은 저장하지 않는다", async () => {
    const user = userEvent.setup();
    setAccount();
    renderPanel();
    const input = screen.getByLabelText("닉네임");
    await user.clear(input);
    await user.type(input, "가");
    await user.click(screen.getByRole("button", { name: "변경" }));
    expect(supabase.update).not.toHaveBeenCalled();
    expect(await screen.findByText(/2~12자로 정해 주세요/)).toBeInTheDocument();
  });
});
