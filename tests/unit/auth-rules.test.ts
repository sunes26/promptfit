import { describe, expect, it } from "vitest";
import {
  authErrorMessage,
  isValidNickname,
  isValidPassword,
  safeNextPath,
  validateSignup,
  type SignupInput,
} from "@/lib/auth/rules";

const ok: SignupInput = {
  email: "name@example.com",
  password: "abcd1234",
  passwordConfirm: "abcd1234",
  nickname: "프롬프터",
  over14: true,
  terms: true,
  privacy: true,
};

describe("auth rules", () => {
  it("accepts a complete signup", () => {
    expect(validateSignup(ok)).toEqual({});
  });

  it("needs letters and digits, 8+ chars", () => {
    expect(isValidPassword("abcdefgh")).toBe(false);
    expect(isValidPassword("12345678")).toBe(false);
    expect(isValidPassword("abc123")).toBe(false);
    expect(isValidPassword("abc12345")).toBe(true);
  });

  it("checks nickname length 2~12", () => {
    expect(isValidNickname("가")).toBe(false);
    expect(isValidNickname("가나")).toBe(true);
    expect(isValidNickname("가".repeat(13))).toBe(false);
  });

  it("flags mismatch and missing required consents", () => {
    const errors = validateSignup({ ...ok, passwordConfirm: "abcd12345", terms: false, over14: false });
    expect(errors.passwordConfirm).toMatch(/위 칸과 달라요/);
    expect(errors.terms).toBeDefined();
    expect(errors.over14).toBeDefined();
    expect(errors.privacy).toBeUndefined();
  });

  it("maps Supabase errors to plain Korean", () => {
    expect(authErrorMessage("Invalid login credentials")).toMatch(/맞지 않아요/);
    expect(authErrorMessage("Unsupported provider: provider is not enabled")).toMatch(/준비 중/);
    expect(authErrorMessage("User already registered")).toMatch(/이미 가입한/);
    expect(authErrorMessage("something odd")).toMatch(/잠시 뒤에/);
  });

  it("only allows in-site return paths", () => {
    expect(safeNextPath("/me")).toBe("/me");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});
