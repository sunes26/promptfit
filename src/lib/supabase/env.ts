/**
 * Supabase 접속 정보. 브라우저에 나가도 되는 값(주소, publishable 키)만 다룬다.
 * service_role 같은 비밀 키는 여기에 두지 않는다(NEXT_PUBLIC_ 접두사 금지).
 */
export interface SupabaseEnv {
  readonly url: string;
  readonly publishableKey: string;
}

const MIN_KEY_LENGTH = 20;

/** 유효한 URL이면서 https:// 또는 http://127.0.0.1(로컬 Supabase)로 시작해야 한다. zod를 클라이언트 번들에 싣지 않으려고 직접 검사한다. */
function isAllowedUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!value.startsWith("https://") && !value.startsWith("http://127.0.0.1")) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * 환경 변수에서 Supabase 접속 정보를 읽는다. 값이 없거나 형식이 틀리면 null.
 * NEXT_PUBLIC_ 값은 빌드할 때 글자 그대로 바뀌므로 process.env.X 형태로만 읽는다.
 */
export function readSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!isAllowedUrl(url)) return null;
  if (typeof publishableKey !== "string" || publishableKey.length < MIN_KEY_LENGTH) return null;
  return { url, publishableKey };
}

/** 접속 정보가 없으면 오류를 던진다. 클라이언트를 만들 때 쓴다. */
export function requireSupabaseEnv(): SupabaseEnv {
  const env = readSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase 환경 변수가 없어요. .env.local에 NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 넣어 주세요.",
    );
  }
  return env;
}
