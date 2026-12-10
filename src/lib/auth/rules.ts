/** 회원가입·로그인 입력 규칙과 안내 문구. 화면과 테스트가 같은 규칙을 쓴다. */

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 12;
export const PASSWORD_MIN = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

/** 영문과 숫자를 모두 넣고 8자 이상 */
export function isValidPassword(value: string): boolean {
  return value.length >= PASSWORD_MIN && /[A-Za-z]/.test(value) && /\d/.test(value);
}

export function isValidNickname(value: string): boolean {
  const v = value.trim();
  return v.length >= NICKNAME_MIN && v.length <= NICKNAME_MAX;
}

/**
 * 쓸 수 없는 닉네임(DB private.is_reserved_nickname과 같은 규칙, 운영진이 아닐 때).
 * 탈퇴한 회원·자동 닉네임 사칭과 운영진 사칭을 막는다. 공백·기호는 빼고 소문자로 비교한다.
 */
export function isReservedNickname(value: string): boolean {
  const v = value.replace(/[^0-9A-Za-z\uAC00-\uD7A3]/g, "").toLowerCase();
  return (
    v.startsWith("탈퇴한회원") ||
    v.startsWith("탈퇴회원") ||
    /^회원[0-9a-f]{6,7}$/.test(v) ||
    /(운영자|운영진|운영팀|관리자|admin|moderator|프롬핏|promptfit)/.test(v)
  );
}

export const NICKNAME_RESERVED_MESSAGE = "운영진이나 탈퇴한 회원으로 보일 수 있는 닉네임은 쓸 수 없어요. 다른 이름을 입력해 주세요.";

export const PASSWORD_MISMATCH_MESSAGE =
  "비밀번호가 위 칸과 달라요. 보기를 눌러 두 칸을 비교한 뒤, 위 칸과 똑같이 다시 입력해 주세요.";

export interface SignupInput {
  email: string;
  password: string;
  passwordConfirm: string;
  nickname: string;
  over14: boolean;
  terms: boolean;
  privacy: boolean;
}

export type SignupErrors = Partial<Record<keyof SignupInput, string>>;

export function validateSignup(input: SignupInput): SignupErrors {
  const errors: SignupErrors = {};
  if (!isValidEmail(input.email)) errors.email = "이메일 주소를 다시 확인해 주세요. 예: name@example.com";
  if (!isValidPassword(input.password)) errors.password = "영문과 숫자를 섞어 8자 이상으로 만들어 주세요.";
  if (input.password !== input.passwordConfirm) errors.passwordConfirm = PASSWORD_MISMATCH_MESSAGE;
  if (!isValidNickname(input.nickname))
    errors.nickname = `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자로 정해 주세요.`;
  else if (isReservedNickname(input.nickname)) errors.nickname = NICKNAME_RESERVED_MESSAGE;
  if (!input.over14) errors.over14 = "만 14세 이상만 가입할 수 있어요.";
  if (!input.terms) errors.terms = "이용약관에 동의해 주세요.";
  if (!input.privacy) errors.privacy = "개인정보 수집·이용에 동의해 주세요.";
  return errors;
}

/** 가입이 DB에서 거절됐을 때(관리자가 가입을 끈 경우 등). Supabase 원문은 "Database error saving new user"다. */
export const SIGNUP_BLOCKED_MESSAGE = "지금은 새 회원 가입을 잠시 멈췄어요. 이미 가입했다면 로그인해 주세요.";

export function isSignupBlocked(raw: string | undefined | null): boolean {
  return (raw ?? "").toLowerCase().includes("database error saving new user");
}

/** Supabase 오류를 초보자가 읽을 수 있는 말로 바꾼다. 원문은 화면에 보이지 않는다. */
export function authErrorMessage(raw: string | undefined | null): string {
  const m = (raw ?? "").toLowerCase();
  if (isSignupBlocked(m)) return SIGNUP_BLOCKED_MESSAGE;
  if (m.includes("invalid login credentials"))
    return "이메일이나 비밀번호가 맞지 않아요. 다시 확인해 주세요.";
  if (m.includes("email not confirmed"))
    return "가입 확인 메일의 링크를 먼저 눌러 주세요. 메일이 안 보이면 스팸함도 확인해 주세요.";
  if (m.includes("already registered") || m.includes("already been registered")) {
    return "이미 가입한 이메일이에요. 로그인해 주세요.";
  }
  if (m.includes("provider is not enabled") || m.includes("unsupported provider")) {
    return "이 로그인 방법은 아직 준비 중이에요. 다른 방법을 써 주세요.";
  }
  if (m.includes("email address") && m.includes("invalid")) {
    return "이 이메일 주소로는 가입할 수 없어요. 실제로 쓰는 다른 이메일을 입력해 주세요.";
  }
  if (m.includes("rate limit") || m.includes("too many"))
    return "요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.";
  if (m.includes("password")) return "비밀번호는 영문과 숫자를 섞어 8자 이상이어야 해요.";
  return "지금은 처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.";
}

/** 로그인 뒤 돌아갈 주소. 바깥 주소로 튕기지 않게 사이트 안 경로만 허용한다. */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  if (hasUnsafePathChar(value)) return "/";
  // 탭·개행처럼 URL 파서가 지우는 글자로 `//host`가 되는 우회를 막으려고, 실제로 파싱해 같은 출처인지도 확인한다.
  try {
    if (new URL(value, PARSE_BASE).origin !== PARSE_BASE) return "/";
  } catch {
    return "/";
  }
  return value;
}

const PARSE_BASE = "http://x.invalid";

/** 제어문자(0x00-0x1f, 0x7f)와 백슬래시. 브라우저가 지우거나 `/`로 바꿔 읽어 바깥 주소가 될 수 있다. */
function hasUnsafePathChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return true;
  }
  return false;
}

/** 주소창 쿼리(`?next=...`)에서 로그인 뒤 돌아갈 경로를 읽는다. 없거나 위험하면 홈. */
export function nextFromSearch(search: string): string {
  return safeNextPath(new URLSearchParams(search).get("next"));
}
