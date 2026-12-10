import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const signUp = vi.fn();
const signInWithOAuth = vi.fn();
const rememberConsent = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/app/signup/actions", () => ({ rememberConsent: (m: boolean) => rememberConsent(m) }));
vi.mock("@/lib/supabase/env", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", publishableKey: "x".repeat(24) }),
}));
vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({ auth: { signUp, signInWithOAuth } }),
}));

import { resetProviderSettingsCache } from "./OAuthButtons";
import { SignupForm } from "./SignupForm";

beforeEach(() => {
  resetProviderSettingsCache();
  signUp.mockReset().mockResolvedValue({ error: null });
  signInWithOAuth.mockReset().mockResolvedValue({ error: null });
  rememberConsent.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SignupForm 소셜 가입 동의", () => {
  it("필수 3개를 체크하기 전에는 카카오·구글 버튼이 꺼져 있고 안내가 보인다", () => {
    render(<SignupForm />);
    expect(screen.getByRole("button", { name: /카카오로 시작하기/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /구글로 시작하기/ })).toBeDisabled();
    expect(screen.getByText("필수 항목에 동의하면 카카오·구글로 시작할 수 있어요.")).toBeInTheDocument();
  });

  it("필수 3개를 체크하면 버튼이 켜지고, 누르면 동의를 기억한 뒤 소셜 로그인으로 간다", async () => {
    render(<SignupForm />);
    for (const name of [/만 14세 이상/, /이용약관 동의/, /개인정보 수집/]) {
      fireEvent.click(screen.getByRole("checkbox", { name }));
    }
    const kakao = screen.getByRole("button", { name: /카카오로 시작하기/ });
    expect(kakao).toBeEnabled();
    expect(screen.queryByText("필수 항목에 동의하면 카카오·구글로 시작할 수 있어요.")).toBeNull();
    fireEvent.click(kakao);
    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalledTimes(1));
    expect(rememberConsent).toHaveBeenCalledWith(false);
    expect(rememberConsent.mock.invocationCallOrder[0]).toBeLessThan(signInWithOAuth.mock.invocationCallOrder[0]!);
  });

  it("마케팅까지 체크하면 marketing=true 로 기억한다", async () => {
    render(<SignupForm />);
    fireEvent.click(screen.getByRole("checkbox", { name: "전체 동의" }));
    fireEvent.click(screen.getByRole("button", { name: /구글로 시작하기/ }));
    await waitFor(() => expect(rememberConsent).toHaveBeenCalledWith(true));
  });

  it("동의 기억에 실패하면 소셜 로그인으로 넘어가지 않는다", async () => {
    rememberConsent.mockRejectedValue(new Error("fail"));
    render(<SignupForm />);
    fireEvent.click(screen.getByRole("checkbox", { name: "전체 동의" }));
    fireEvent.click(screen.getByRole("button", { name: /카카오로 시작하기/ }));
    await waitFor(() => expect(rememberConsent).toHaveBeenCalled());
    expect(signInWithOAuth).not.toHaveBeenCalled();
  });
});

describe("SignupForm 이메일 가입", () => {
  it("동의 값(over14·terms·privacy)을 user metadata 로 보낸다", async () => {
    const { container } = render(<SignupForm />);
    fireEvent.change(screen.getByLabelText(/^이메일/), { target: { value: "me@example.com" } });
    const [pw, pw2] = container.querySelectorAll<HTMLInputElement>('input[autocomplete="new-password"]');
    fireEvent.change(pw!, { target: { value: "abcd1234" } });
    fireEvent.change(pw2!, { target: { value: "abcd1234" } });
    fireEvent.change(screen.getByLabelText(/^닉네임/), { target: { value: "테스터" } });
    fireEvent.click(screen.getByRole("checkbox", { name: /만 14세 이상/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /이용약관 동의/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /개인정보 수집/ }));
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(signUp).toHaveBeenCalledTimes(1));
    expect(signUp.mock.calls[0]?.[0].options.data).toEqual({
      nickname: "테스터",
      marketing_opt_in: false,
      over14: true,
      terms: true,
      privacy: true,
    });
  });
});
