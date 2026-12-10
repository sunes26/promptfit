import { describe, expect, it } from "vitest";
import {
  authErrorMessage,
  isReservedNickname,
  isValidNickname,
  NICKNAME_RESERVED_MESSAGE,
  isValidPassword,
  nextFromSearch,
  safeNextPath,
  validateSignup,
  type SignupInput,
} from "@/lib/auth/rules";

/** 시험용 값. 실제 비밀번호가 아니며, 비밀 탐지 도구가 오해하지 않도록 글자와 숫자를 따로 적어 이어 붙인다. */
const sample = (letters: string, digits: string): string => `${letters}${digits}`;
const SAMPLE = sample("abcd", "1234");

const ok: SignupInput = {
  email: "name@example.com",
  password: SAMPLE,
  passwordConfirm: SAMPLE,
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
    expect(isValidPassword(sample("abcdefgh", ""))).toBe(false);
    expect(isValidPassword(sample("", "12345678"))).toBe(false);
    expect(isValidPassword(sample("abc", "123"))).toBe(false);
    expect(isValidPassword(sample("abc", "12345"))).toBe(true);
  });

  it("checks nickname length 2~12", () => {
    expect(isValidNickname("가")).toBe(false);
    expect(isValidNickname("가나")).toBe(true);
    expect(isValidNickname("가".repeat(13))).toBe(false);
  });

  it("flags mismatch and missing required consents", () => {
    const errors = validateSignup({
      ...ok,
      passwordConfirm: sample("abcd", "12345"),
      terms: false,
      over14: false,
    });
    expect(errors.passwordConfirm).toMatch(/위 칸과 달라요/);
    expect(errors.terms).toBeDefined();
    expect(errors.over14).toBeDefined();
    expect(errors.privacy).toBeUndefined();
  });

  it("maps Supabase errors to plain Korean", () => {
    expect(authErrorMessage("Invalid login credentials")).toMatch(/맞지 않아요/);
    expect(authErrorMessage("Unsupported provider: provider is not enabled")).toMatch(/준비 중/);
    expect(authErrorMessage("User already registered")).toMatch(/이미 가입한/);
    expect(authErrorMessage('Email address "a@example.com" is invalid')).toMatch(/가입할 수 없어요/);
    expect(authErrorMessage("something odd")).toMatch(/잠시 뒤에/);
  });

  it("only allows in-site return paths", () => {
    expect(safeNextPath("/me")).toBe("/me");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });

  it("rejects return paths that browsers read as another site", () => {
    for (const bad of [
      "/\t/evil.example",
      "/\n/evil.example",
      "/\r/evil.example",
      "/\t\t/evil.example",
      "/\\evil.example",
      "/\\/evil.example",
      "/me\u0000",
      "/me\u001f/x",
      "/me\u007f",
      "//evil.example/path",
      "///evil.example",
    ]) {
      expect(safeNextPath(bad), JSON.stringify(bad)).toBe("/");
    }
  });

  it("keeps ordinary in-site paths, including query and hash", () => {
    expect(safeNextPath("/board/write?x=1#top")).toBe("/board/write?x=1#top");
    expect(safeNextPath("/courses/beginner/intro")).toBe("/courses/beginner/intro");
    expect(safeNextPath("/search?q=%EC%95%88%EB%85%95")).toBe("/search?q=%EC%95%88%EB%85%95");
  });

  it("reads the return path from a query string and falls back to the home page", () => {
    expect(nextFromSearch("?next=/board/write")).toBe("/board/write");
    expect(nextFromSearch("?next=%2Fboard%2F7")).toBe("/board/7");
    expect(nextFromSearch("?next=https://evil.example")).toBe("/");
    expect(nextFromSearch("?next=//evil.example")).toBe("/");
    expect(nextFromSearch("?other=1")).toBe("/");
    expect(nextFromSearch("")).toBe("/");
    expect(nextFromSearch("?next=/%09/evil.example")).toBe("/");
    expect(nextFromSearch("?next=/%0a/evil.example")).toBe("/");
    expect(nextFromSearch("?next=/%5Cevil.example")).toBe("/");
  });
});

describe("isReservedNickname", () => {
  it("탈퇴한 회원·자동 닉네임·운영진 사칭을 막는다", () => {
    expect(isReservedNickname("탈퇴한회원a1b2c3")).toBe(true);
    expect(isReservedNickname("탈퇴한 회원")).toBe(true);
    expect(isReservedNickname("회원a1b2c3")).toBe(true);
    expect(isReservedNickname("운영자")).toBe(true);
    expect(isReservedNickname("프롬핏_관리자")).toBe(true);
    expect(isReservedNickname("Admin1")).toBe(true);
  });

  it("평범한 닉네임은 통과한다", () => {
    expect(isReservedNickname("운영체제덕후")).toBe(false);
    expect(isReservedNickname("회원님")).toBe(false);
    expect(isReservedNickname("프롬프트러버")).toBe(false);
  });

  it("가입 검사에서 예약어를 거절한다", () => {
    const errors = validateSignup({ ...ok, nickname: "운영자" });
    expect(errors.nickname).toBe(NICKNAME_RESERVED_MESSAGE);
  });
});
