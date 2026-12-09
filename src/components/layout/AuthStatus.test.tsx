import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("next/link", () => ({
  default: ({ children, ...rest }: { children: React.ReactNode } & Record<string, unknown>) => <a {...rest}>{children}</a>,
}));

const getUser = vi.fn();
const unsubscribe = vi.fn();
const signOut = vi.fn();
const createClient = vi.fn(() => ({
  auth: {
    getUser,
    signOut,
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe } } }),
  },
}));
vi.mock("@/lib/supabase/client", () => ({ createSupabaseBrowserClient: () => createClient() }));

import { AuthStatus } from "./AuthStatus";

const COOKIE = "sb-abcdefgh-auth-token";

function setCookie(name: string | null): void {
  for (const c of document.cookie.split(";")) {
    const n = c.split("=")[0]?.trim();
    if (n) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
  if (name) document.cookie = `${name}=x; path=/`;
}

beforeEach(() => {
  pathname = "/";
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefghijklmnop.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test_key_1234567890");
  getUser.mockResolvedValue({ data: { user: { email: "kim@example.com", user_metadata: { nickname: "김프롬" } } } });
  setCookie(null);
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("AuthStatus", () => {
  it("세션 쿠키가 없으면 로그인·회원가입을 보이고 supabase 클라이언트를 받지 않는다", async () => {
    render(<AuthStatus />);
    expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "회원가입" })).toHaveAttribute("href", "/signup");
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();
    expect(getUser).not.toHaveBeenCalled();
  });

  it("세션 쿠키가 있으면 클라이언트를 지연 로드해 닉네임을 보인다", async () => {
    setCookie(COOKIE);
    render(<AuthStatus />);
    expect(await screen.findByText("김프롬")).toBeInTheDocument();
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("link", { name: "로그인" })).toBeNull();
  });

  it("긴 세션은 쿠키가 .0 조각으로 나뉘어도 알아본다", async () => {
    setCookie(`${COOKIE}.0`);
    render(<AuthStatus />);
    expect(await screen.findByText("김프롬")).toBeInTheDocument();
  });

  it("무관한 쿠키만 있으면 받지 않는다", async () => {
    setCookie("sb-abcdefgh-code-verifier");
    render(<AuthStatus />);
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();
  });

  it("Supabase 환경 변수가 없으면 쿠키가 있어도 받지 않는다", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    setCookie(COOKIE);
    render(<AuthStatus />);
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "로그인" })).toBeInTheDocument();
  });

  it("경로가 바뀌면 쿠키를 다시 보고, 로그인 직후 헤더가 갱신된다", async () => {
    const { rerender } = render(<AuthStatus />);
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();

    setCookie(COOKIE); // 같은 탭에서 로그인
    expect(createClient).not.toHaveBeenCalled(); // 쿠키만 생겼을 뿐 아직 다시 그려지지 않았다

    pathname = "/me";
    rerender(<AuthStatus />);
    expect(await screen.findByText("김프롬")).toBeInTheDocument();
  });

  it("쿠키가 사라진 뒤 경로가 바뀌면 로그인 전 화면으로 돌아가고 구독을 푼다", async () => {
    setCookie(COOKIE);
    const { rerender } = render(<AuthStatus />);
    await screen.findByText("김프롬");

    setCookie(null);
    pathname = "/guides";
    rerender(<AuthStatus />);
    await waitFor(() => expect(screen.getByRole("link", { name: "로그인" })).toBeInTheDocument());
    expect(unsubscribe).toHaveBeenCalled();
  });
});
