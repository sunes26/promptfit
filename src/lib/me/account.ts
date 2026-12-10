/**
 * 내 계정 정보를 화면에서 쓰는 모양으로 바꾸는 순수 함수들.
 * Supabase 호출은 account-client.ts가 맡고, 여기는 값 변환과 문구만 다룬다(테스트하기 쉽게).
 */

import { NICKNAME_RESERVED_MESSAGE } from "@/lib/auth/rules";

export interface Account {
  id: string;
  email: string | null;
  nickname: string;
  /** 마지막으로 닉네임을 바꾼 시각. 가입 때 정한 닉네임은 null */
  nicknameChangedAt: string | null;
  /** 가입 시각(auth.users.created_at) */
  joinedAt: string | null;
  /** 로그인에 쓰는 방법: email, google, kakao … */
  providers: readonly string[];
}

export type AccountState =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "member"; account: Account };

/** 닉네임을 한 번 바꾸면 다시 바꾸기까지 기다려야 하는 날 수(DB 트리거와 같은 값) */
export const NICKNAME_COOLDOWN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

interface UserLike {
  id: string;
  email?: string | null;
  created_at?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
}

interface ProfileLike {
  nickname: string;
  nickname_changed_at: string | null;
}

function providersOf(user: UserLike): string[] {
  const list = user.app_metadata?.providers;
  if (Array.isArray(list)) {
    const names = list.filter((p): p is string => typeof p === "string");
    if (names.length > 0) return names;
  }
  const single = user.app_metadata?.provider;
  return typeof single === "string" ? [single] : [];
}

export function toAccount(user: UserLike, profile: ProfileLike | null): Account {
  const fromMeta = user.user_metadata?.nickname;
  const metaNickname = typeof fromMeta === "string" && fromMeta.trim() ? fromMeta.trim() : null;
  return {
    id: user.id,
    email: user.email ?? null,
    nickname: profile?.nickname ?? metaNickname ?? user.email?.split("@")[0] ?? "회원",
    nicknameChangedAt: profile?.nickname_changed_at ?? null,
    joinedAt: user.created_at ?? null,
    providers: providersOf(user),
  };
}

/** 이메일+비밀번호로 가입한 계정인지. 소셜 로그인 계정은 비밀번호가 없다. */
export function hasPasswordLogin(account: Pick<Account, "providers">): boolean {
  return account.providers.includes("email");
}

const PROVIDER_LABEL: Record<string, string> = {
  email: "이메일",
  google: "Google",
  kakao: "카카오",
};

/** 로그인 방법 이름. 모르는 값은 그대로 보여 준다. */
export function providerLabel(provider: string): string {
  return PROVIDER_LABEL[provider] ?? provider;
}

/** 대표 로그인 방법 하나. 소셜이 있으면 소셜을 먼저 보여 준다. */
export function primaryProvider(account: Pick<Account, "providers">): string | null {
  const social = account.providers.find((p) => p !== "email");
  return social ?? account.providers[0] ?? null;
}

/** "2026.11.02" 모양. 값이 없거나 읽을 수 없으면 null. 한국 날짜 기준. */
export function formatDotDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return null;
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(time));
  const pick = (type: string): string => parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("year")}.${pick("month")}.${pick("day")}`;
}

/** 닉네임을 다시 바꿀 수 있게 되는 시각. 아직 바꾼 적이 없으면 null(지금 바로 가능). */
export function nextNicknameChangeAt(changedAt: string | null): Date | null {
  if (!changedAt) return null;
  const time = Date.parse(changedAt);
  if (Number.isNaN(time)) return null;
  return new Date(time + NICKNAME_COOLDOWN_DAYS * DAY_MS);
}

export function canChangeNickname(changedAt: string | null, now: Date = new Date()): boolean {
  const next = nextNicknameChangeAt(changedAt);
  return next === null || next.getTime() <= now.getTime();
}

/** 닉네임 저장 오류를 읽을 수 있는 말로 바꾼다. 원문은 화면에 보이지 않는다. */
export function nicknameErrorMessage(error: { code?: string; message?: string } | null | undefined): string {
  const message = (error?.message ?? "").toLowerCase();
  if (message.includes("nickname_reserved")) {
    return NICKNAME_RESERVED_MESSAGE;
  }
  if (message.includes("nickname_change_too_soon")) {
    return `닉네임은 ${NICKNAME_COOLDOWN_DAYS}일에 한 번만 바꿀 수 있어요.`;
  }
  if (error?.code === "23505" || message.includes("duplicate") || message.includes("unique")) {
    return "이미 다른 분이 쓰는 닉네임이에요. 다른 이름을 입력해 주세요.";
  }
  if (message.includes("profiles_nickname_length") || error?.code === "23514") {
    return "닉네임은 2~12자로 정해 주세요.";
  }
  return "지금은 닉네임을 바꾸지 못했어요. 잠시 뒤에 다시 시도해 주세요.";
}
