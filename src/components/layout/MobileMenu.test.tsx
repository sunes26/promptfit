import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ prefetch, children, ...rest }: { prefetch?: unknown; children: React.ReactNode } & Record<string, unknown>) => (
    <a data-prefetch={String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));

const getUser = vi.fn();
const signOut = vi.fn();
const rpc = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({
    rpc,
    auth: { getUser, signOut, onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }) },
  }),
}));

import { AuthSessionProvider } from "./AuthSession";
import { MobileMenu } from "./MobileMenu";

const NAV = [{ href: "/courses", label: "학습 코스" }] as const;
const COOKIE = "sb-abcdefgh-auth-token";

function setCookie(name: string | null): void {
  for (const c of document.cookie.split(";")) {
    const n = c.split("=")[0]?.trim();
    if (n) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
  if (name) document.cookie = `${name}=x; path=/`;
}

const renderMenu = () =>
  render(
    <AuthSessionProvider>
      <MobileMenu items={NAV} />
    </AuthSessionProvider>,
  );
const admin = () => screen.queryByRole("link", { name: "관리자 페이지", hidden: true });

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefghijklmnop.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test_key_1234567890");
  getUser.mockResolvedValue({ data: { user: { id: "u1", email: "kim@example.com", user_metadata: { nickname: "김프롬" } } } });
  rpc.mockResolvedValue({ data: { id: "u1", role: "member", nickname: "김프롬", email_confirmed: true }, error: null });
  setCookie(null);
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("MobileMenu 계정 영역", () => {
  it("로그인 전에는 로그인·회원가입 버튼과 주 메뉴가 있다", async () => {
    renderMenu();
    await act(async () => {});
    expect(screen.getByRole("link", { name: "로그인", hidden: true })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "회원가입", hidden: true })).toHaveAttribute("href", "/signup");
    expect(screen.getByRole("link", { name: "학습 코스", hidden: true })).toBeInTheDocument();
    expect(admin()).toBeNull();
  });

  it("로그인하면 닉네임·일반 회원 표시와 내 메뉴, 로그아웃이 보이고 관리자 페이지는 없다", async () => {
    setCookie(COOKIE);
    renderMenu();
    expect(await screen.findByText("김프롬", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("일반 회원")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "내 학습 기록", hidden: true })).toHaveAttribute("href", "/me");
    expect(screen.getByRole("link", { name: "내 활동", hidden: true })).toHaveAttribute("href", "/me/activity");
    expect(screen.getByRole("link", { name: "설정", hidden: true })).toHaveAttribute("href", "/me/settings");
    expect(screen.getByRole("button", { name: "로그아웃", hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "로그인", hidden: true })).toBeNull();
    await act(async () => {});
    expect(admin()).toBeNull();
  });

  it("rpc가 실패하거나 null이면 관리자 페이지가 없다", async () => {
    for (const arrange of [
      () => rpc.mockResolvedValue({ data: null, error: { message: "x" } }),
      () => rpc.mockRejectedValue(new Error("net")),
      () => rpc.mockResolvedValue({ data: null, error: null }),
    ]) {
      arrange();
      setCookie(COOKIE);
      renderMenu();
      await screen.findByText("김프롬", { exact: true });
      await act(async () => {});
      expect(admin()).toBeNull();
      cleanup();
    }
  });

  it("운영자면 /admin 링크와 '운영자' 표시가 있다", async () => {
    rpc.mockResolvedValue({ data: { id: "u1", role: "moderator", nickname: "김프롬", email_confirmed: true }, error: null });
    setCookie(COOKIE);
    renderMenu();
    await waitFor(() => expect(admin()).toHaveAttribute("href", "/admin"));
    expect(screen.getByText("운영자")).toBeInTheDocument();
  });

  it("로그아웃하면 로그인 전 화면으로 돌아가고 관리자 페이지는 사라진다", async () => {
    rpc.mockResolvedValue({ data: { id: "u1", role: "admin", nickname: "김프롬", email_confirmed: true }, error: null });
    signOut.mockResolvedValue({});
    setCookie(COOKIE);
    renderMenu();
    await waitFor(() => expect(admin()).not.toBeNull());
    screen.getByRole("button", { name: "로그아웃", hidden: true }).click();
    await waitFor(() => expect(screen.getByRole("link", { name: "로그인", hidden: true })).toBeInTheDocument());
    expect(admin()).toBeNull();
    expect(signOut).toHaveBeenCalled();
  });
});
