import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const push = vi.fn();
const refresh = vi.fn();
const signInWithPassword = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh, replace: vi.fn() }) }));
vi.mock("@/lib/supabase/env", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", publishableKey: "x".repeat(24) }),
}));
vi.mock("@/lib/supabase/client", () => ({ createSupabaseBrowserClient: () => ({ auth: { signInWithPassword } }) }));
vi.mock("./OAuthButtons", () => ({ AuthNotReady: () => null, OAuthButtons: () => null, OrEmail: () => null }));

import { LoginForm } from "./LoginForm";

beforeEach(() => {
  push.mockReset();
  refresh.mockReset();
  signInWithPassword.mockReset().mockResolvedValue({ error: null });
  window.history.replaceState(null, "", "/login?next=%2Fme%2Fprompts");
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("LoginForm 로그인 뒤 돌아갈 곳", () => {
  it("서버가 그린 화면에서는 로그인 버튼이 꺼져 있어, 스크립트가 붙기 전 제출로 ?next가 사라지지 않는다", () => {
    // 스크립트 전에 누르면 브라우저 기본 제출(GET /login)이 주소의 ?next=를 지운다.
    const html = renderToString(<LoginForm />);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  });

  it("스크립트가 붙으면 버튼이 켜지고, 이메일 로그인 뒤 next 경로로 보낸다", async () => {
    render(<LoginForm />);
    const button = screen.getByRole("button", { name: "로그인" });
    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.type(screen.getByLabelText("이메일"), "a@example.com");
    await userEvent.type(screen.getByLabelText("비밀번호"), "secret123");
    await userEvent.click(button);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/me/prompts"));
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "a@example.com", password: "secret123" });
  });

  it("바깥 주소 next는 홈으로 바꾼다", async () => {
    window.history.replaceState(null, "", "/login?next=%2F%2Fevil.example");
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("이메일"), "a@example.com");
    await userEvent.type(screen.getByLabelText("비밀번호"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "로그인" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
  });
});
