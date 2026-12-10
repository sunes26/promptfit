import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push, refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/env", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", publishableKey: "x".repeat(24) }),
}));
vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({
    auth: { getUser: mocks.getUser, updateUser: mocks.updateUser, signInWithPassword: vi.fn() },
  }),
}));

import { LoginForm } from "./LoginForm";
import { NewPasswordForm } from "./NewPasswordForm";
import { ResetRequestForm } from "./ResetRequestForm";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LoginForm", () => {
  it("비밀번호 재설정 링크가 있다", () => {
    render(<LoginForm />);
    expect(screen.getByRole("link", { name: "비밀번호를 잊었어요" })).toHaveAttribute("href", "/login/reset");
  });
});

describe("ResetRequestForm", () => {
  const submit = (email: string): void => {
    fireEvent.change(screen.getByLabelText("이메일"), { target: { value: email } });
    fireEvent.click(screen.getByRole("button", { name: "재설정 링크 받기" }));
  };

  it("요청이 받아들여지면 보냈다는 안내(role=status)를 보여 준다", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ success: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ResetRequestForm />);
    submit("me@example.com");
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("메일함을 확인해 주세요");
    expect(status).toHaveTextContent("입력한 주소로 가입한 계정이 있으면");
    expect(screen.getByRole("link", { name: "로그인으로 돌아가기" })).toHaveAttribute("href", "/login");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/reset-password",
      expect.objectContaining({ body: JSON.stringify({ email: "me@example.com" }) }),
    );
  });

  it("이메일 형식이 틀리면 요청하지 않고 오류를 보여 준다", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ResetRequestForm />);
    submit("nope");
    expect(await screen.findByRole("alert")).toHaveTextContent("이메일 주소를 다시 확인해 주세요");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("횟수 제한 문구를 그대로 보여 주고 보냈다는 안내는 띄우지 않는다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: () => Promise.resolve({ success: false, error: { message: "요청이 너무 잦아요. 잠시 뒤에 다시 시도해 주세요." } }),
      }),
    );
    render(<ResetRequestForm />);
    submit("me@example.com");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("요청이 너무 잦아요"));
    expect(screen.queryByText("메일함을 확인해 주세요")).toBeNull();
  });
});

describe("NewPasswordForm", () => {
  const fill = (a: string, b: string): void => {
    fireEvent.change(screen.getByLabelText("새 비밀번호", { selector: "input" }), { target: { value: a } });
    fireEvent.change(screen.getByLabelText("새 비밀번호 확인", { selector: "input" }), { target: { value: b } });
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 바꾸기" }));
  };

  it("세션이 없으면 만료 안내와 다시 받기 링크를 보여 준다", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    render(<NewPasswordForm />);
    expect(await screen.findByText("링크가 만료됐거나 이미 사용됐어요.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "재설정 링크 다시 받기" })).toHaveAttribute("href", "/login/reset");
  });

  it("약한 비밀번호는 updateUser를 부르지 않는다", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "u" } } });
    render(<NewPasswordForm />);
    await screen.findByRole("button", { name: "비밀번호 바꾸기" });
    fill("abcdefgh", "abcdefgh");
    expect(await screen.findByRole("alert")).toHaveTextContent("영문과 숫자를 섞어 8자 이상");
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("두 칸이 다르면 불일치 문구를 보여 준다", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "u" } } });
    render(<NewPasswordForm />);
    await screen.findByRole("button", { name: "비밀번호 바꾸기" });
    fill("abcd1234", "abcd12345");
    expect(await screen.findByRole("alert")).toHaveTextContent("비밀번호가 위 칸과 달라요");
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("성공하면 updateUser를 부르고 안내 뒤 홈으로 보낸다", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "u" } } });
    mocks.updateUser.mockResolvedValue({ error: null });
    render(<NewPasswordForm />);
    await screen.findByRole("button", { name: "비밀번호 바꾸기" });
    fill("abcd1234", "abcd1234");
    expect(await screen.findByText("비밀번호를 바꿨어요.")).toBeInTheDocument();
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "abcd1234" });
    expect(mocks.push).toHaveBeenCalledWith("/");
  });

  it("Supabase 오류는 풀어 쓴 문구로 보여 준다", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "u" } } });
    mocks.updateUser.mockResolvedValue({ error: { message: "Auth session missing" } });
    render(<NewPasswordForm />);
    await screen.findByRole("button", { name: "비밀번호 바꾸기" });
    fill("abcd1234", "abcd1234");
    expect(await screen.findByRole("alert")).toHaveTextContent("지금은 처리하지 못했어요");
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
