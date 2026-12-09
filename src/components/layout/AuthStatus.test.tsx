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
const rpc = vi.fn();
const createClient = vi.fn(() => ({
  rpc,
  auth: {
    getUser,
    signOut,
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe } } }),
  },
}));
vi.mock("@/lib/supabase/client", () => ({ createSupabaseBrowserClient: () => createClient() }));

import { AuthSessionProvider } from "./AuthSession";
import { AuthStatus } from "./AuthStatus";

const renderStatus = () =>
  render(
    <AuthSessionProvider>
      <AuthStatus />
    </AuthSessionProvider>,
  );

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
  getUser.mockResolvedValue({ data: { user: { id: "u1", email: "kim@example.com", user_metadata: { nickname: "김프롬" } } } });
  rpc.mockResolvedValue({ data: { id: "u1", role: "member", nickname: "김프롬", email_confirmed: true }, error: null });
  setCookie(null);
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("AuthStatus", () => {
  it("세션 쿠키가 없으면 로그인·회원가입을 보이고 supabase 클라이언트를 받지 않는다", async () => {
    renderStatus();
    expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "회원가입" })).toHaveAttribute("href", "/signup");
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();
    expect(getUser).not.toHaveBeenCalled();
  });

  it("세션 쿠키가 있으면 클라이언트를 지연 로드해 닉네임을 보인다", async () => {
    setCookie(COOKIE);
    renderStatus();
    expect(await screen.findByText("김프롬")).toBeInTheDocument();
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("link", { name: "로그인" })).toBeNull();
  });

  it("긴 세션은 쿠키가 .0 조각으로 나뉘어도 알아본다", async () => {
    setCookie(`${COOKIE}.0`);
    renderStatus();
    expect(await screen.findByText("김프롬")).toBeInTheDocument();
  });

  it("무관한 쿠키만 있으면 받지 않는다", async () => {
    setCookie("sb-abcdefgh-code-verifier");
    renderStatus();
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();
  });

  it("Supabase 환경 변수가 없으면 쿠키가 있어도 받지 않는다", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    setCookie(COOKIE);
    renderStatus();
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "로그인" })).toBeInTheDocument();
  });

  it("경로가 바뀌면 쿠키를 다시 보고, 로그인 직후 헤더가 갱신된다", async () => {
    const { rerender } = renderStatus();
    await act(async () => {});
    expect(createClient).not.toHaveBeenCalled();

    setCookie(COOKIE); // 같은 탭에서 로그인
    expect(createClient).not.toHaveBeenCalled(); // 쿠키만 생겼을 뿐 아직 다시 그려지지 않았다

    pathname = "/me";
    rerender(<AuthSessionProvider><AuthStatus /></AuthSessionProvider>);
    expect(await screen.findByText("김프롬")).toBeInTheDocument();
  });

  it("쿠키가 사라진 뒤 경로가 바뀌면 로그인 전 화면으로 돌아가고 구독을 푼다", async () => {
    setCookie(COOKIE);
    const { rerender } = renderStatus();
    await screen.findByText("김프롬");

    setCookie(null);
    pathname = "/guides";
    rerender(<AuthSessionProvider><AuthStatus /></AuthSessionProvider>);
    await waitFor(() => expect(screen.getByRole("link", { name: "로그인" })).toBeInTheDocument());
    expect(unsubscribe).toHaveBeenCalled();
  });

  describe("운영자 전용 '관리자 페이지' 항목", () => {
    const open = async (): Promise<void> => {
      setCookie(COOKIE);
      renderStatus();
      await screen.findByText("김프롬");
      await act(async () => {});
    };
    const adminLink = () => screen.queryByRole("link", { name: "관리자 페이지", hidden: true });

    it("일반 회원에겐 DOM에 없다", async () => {
      await open();
      expect(adminLink()).toBeNull();
    });

    it("rpc 오류·null·예외·형식 불일치·다른 사용자·이메일 미인증이면 없다", async () => {
      const staff = { id: "u1", role: "admin", nickname: "n", email_confirmed: true };
      const cases: Array<() => void> = [
        () => rpc.mockResolvedValue({ data: staff, error: { message: "boom" } }),
        () => rpc.mockResolvedValue({ data: null, error: null }),
        () => rpc.mockRejectedValue(new Error("network")),
        () => rpc.mockResolvedValue({ data: "admin", error: null }),
        () => rpc.mockResolvedValue({ data: { ...staff, id: "other" }, error: null }),
        () => rpc.mockResolvedValue({ data: { ...staff, email_confirmed: false }, error: null }),
      ];
      for (const arrange of cases) {
        arrange();
        await open();
        expect(adminLink()).toBeNull();
        cleanup();
      }
    });

    it.each(["admin", "moderator"])("%s + 이메일 인증이면 /admin 링크가 있다", async (role) => {
      rpc.mockResolvedValue({ data: { id: "u1", role, nickname: "n", email_confirmed: true }, error: null });
      await open();
      await waitFor(() => expect(adminLink()).toHaveAttribute("href", "/admin"));
    });

    it("확인이 끝나기 전(첫 그림)에는 보이지 않는다", async () => {
      rpc.mockReturnValue(new Promise(() => undefined));
      await open();
      expect(adminLink()).toBeNull();
    });

    it("로그아웃하면 사라진다", async () => {
      rpc.mockResolvedValue({ data: { id: "u1", role: "admin", nickname: "n", email_confirmed: true }, error: null });
      signOut.mockResolvedValue({});
      await open();
      await waitFor(() => expect(adminLink()).not.toBeNull());
      screen.getByRole("button", { name: "로그아웃", hidden: true }).click();
      await waitFor(() => expect(adminLink()).toBeNull());
      expect(screen.getByRole("link", { name: "로그인" })).toBeInTheDocument();
    });
  });
});
