import { describe, expect, it } from "vitest";
import {
  canChangeNickname,
  formatDotDate,
  hasPasswordLogin,
  nextNicknameChangeAt,
  nicknameErrorMessage,
  primaryProvider,
  providerLabel,
  toAccount,
} from "./account";

describe("toAccount", () => {
  it("프로필 닉네임을 우선하고 로그인 방법을 읽는다", () => {
    const account = toAccount(
      {
        id: "u1",
        email: "a@b.co",
        created_at: "2026-11-02T00:00:00Z",
        app_metadata: { providers: ["google"] },
        user_metadata: { nickname: "메타닉" },
      },
      { nickname: "프롬핏러", nickname_changed_at: null },
    );
    expect(account).toEqual({
      id: "u1",
      email: "a@b.co",
      nickname: "프롬핏러",
      nicknameChangedAt: null,
      joinedAt: "2026-11-02T00:00:00Z",
      providers: ["google"],
    });
  });

  it("프로필이 없으면 가입 때 넣은 닉네임, 그것도 없으면 이메일 앞부분을 쓴다", () => {
    expect(toAccount({ id: "u", user_metadata: { nickname: " 가입닉 " } }, null).nickname).toBe("가입닉");
    expect(toAccount({ id: "u", email: "hello@x.io" }, null).nickname).toBe("hello");
    expect(toAccount({ id: "u" }, null).nickname).toBe("회원");
  });

  it("providers 배열이 없으면 provider 한 개로 대신한다", () => {
    expect(toAccount({ id: "u", app_metadata: { provider: "kakao" } }, null).providers).toEqual(["kakao"]);
    expect(toAccount({ id: "u" }, null).providers).toEqual([]);
  });
});

describe("로그인 방법", () => {
  it("이메일 가입만 비밀번호를 바꿀 수 있다", () => {
    expect(hasPasswordLogin({ providers: ["email"] })).toBe(true);
    expect(hasPasswordLogin({ providers: ["google"] })).toBe(false);
    expect(hasPasswordLogin({ providers: ["google", "email"] })).toBe(true);
  });

  it("소셜을 대표 방법으로 고른다", () => {
    expect(primaryProvider({ providers: ["email", "google"] })).toBe("google");
    expect(primaryProvider({ providers: ["email"] })).toBe("email");
    expect(primaryProvider({ providers: [] })).toBeNull();
  });

  it("이름을 한글로 바꾸고 모르는 값은 그대로 둔다", () => {
    expect(providerLabel("kakao")).toBe("카카오");
    expect(providerLabel("github")).toBe("github");
  });
});

describe("formatDotDate", () => {
  it("한국 날짜 기준 점 표기로 바꾼다", () => {
    expect(formatDotDate("2026-11-02T00:00:00Z")).toBe("2026.11.02");
    // UTC로는 11월 1일 20시지만 한국은 이미 11월 2일
    expect(formatDotDate("2026-11-01T20:00:00Z")).toBe("2026.11.02");
  });

  it("값이 없거나 틀리면 null", () => {
    expect(formatDotDate(null)).toBeNull();
    expect(formatDotDate("not-a-date")).toBeNull();
  });
});

describe("닉네임 변경 간격", () => {
  const changed = "2026-11-02T00:00:00Z";

  it("바꾼 적이 없으면 바로 바꿀 수 있다", () => {
    expect(nextNicknameChangeAt(null)).toBeNull();
    expect(canChangeNickname(null)).toBe(true);
  });

  it("바꾼 지 30일이 지나야 다시 바꿀 수 있다", () => {
    expect(nextNicknameChangeAt(changed)?.toISOString()).toBe("2026-12-02T00:00:00.000Z");
    expect(canChangeNickname(changed, new Date("2026-12-01T23:59:59Z"))).toBe(false);
    expect(canChangeNickname(changed, new Date("2026-12-02T00:00:00Z"))).toBe(true);
  });
});

describe("nicknameErrorMessage", () => {
  it("DB가 주는 오류를 읽을 수 있는 말로 바꾼다", () => {
    expect(nicknameErrorMessage({ message: "nickname_change_too_soon" })).toContain("30일");
    expect(nicknameErrorMessage({ code: "23505", message: "duplicate key" })).toContain("이미");
    expect(nicknameErrorMessage({ code: "23514" })).toContain("2~12자");
    expect(nicknameErrorMessage(null)).toContain("지금은");
  });
});
