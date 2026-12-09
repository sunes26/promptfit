import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/env", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", publishableKey: "x".repeat(24) }),
}));
vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({ error: { message: "Invalid login credentials" } }),
      signUp: vi.fn(),
    },
  }),
}));

import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SignupForm 약관 오류 접근성", () => {
  it("동의 없이 제출하면 체크박스가 오류 문구와 연결된다", async () => {
    const { container } = render(<SignupForm />);
    fireEvent.submit(container.querySelector("form")!);

    const terms = await screen.findByRole("checkbox", { name: /이용약관 동의/ });
    const error = document.getElementById("signup-terms-error");
    expect(error).not.toBeNull();
    expect(error).toHaveAttribute("role", "alert");
    expect(error).toHaveTextContent("이용약관에 동의해 주세요.");
    expect(terms).toHaveAttribute("aria-invalid", "true");
    expect(terms).toHaveAttribute("aria-describedby", "signup-terms-error");
    expect(screen.getByRole("checkbox", { name: /개인정보 수집/ })).toHaveAttribute("aria-describedby", "signup-privacy-error");
  });

  it("오류가 없는 체크박스에는 aria-invalid·aria-describedby가 없다", () => {
    render(<SignupForm />);
    const terms = screen.getByRole("checkbox", { name: /이용약관 동의/ });
    expect(terms).not.toHaveAttribute("aria-invalid");
    expect(terms).not.toHaveAttribute("aria-describedby");
  });

  it("새 창으로 열리는 약관 링크는 noopener noreferrer를 가진다", () => {
    render(<SignupForm />);
    for (const name of ["이용약관 보기", "개인정보 처리 내용 보기"]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
  });
});

describe("LoginForm 오류 접근성", () => {
  it("오류가 없을 때 입력칸은 오류와 연결되지 않고 알림 영역은 항상 있다", () => {
    render(<LoginForm />);
    expect(screen.getByRole("alert")).toHaveAttribute("id", "login-error");
    expect(screen.getByLabelText("이메일")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("이메일")).not.toHaveAttribute("aria-describedby");
  });

  it("입력이 비어 제출하면 두 입력칸이 오류 문구와 연결된다", async () => {
    const { container } = render(<LoginForm />);
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("모두 입력"));
    for (const input of [screen.getByLabelText("이메일"), screen.getByLabelText("비밀번호")]) {
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAttribute("aria-describedby", "login-error");
    }
  });
});
