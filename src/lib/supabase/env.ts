import { z } from "zod";

/**
 * Supabase 접속 정보. 브라우저에 나가도 되는 값(주소, publishable 키)만 다룬다.
 * service_role 같은 비밀 키는 여기에 두지 않는다(NEXT_PUBLIC_ 접두사 금지).
 */
export interface SupabaseEnv {
  readonly url: string;
  readonly publishableKey: string;
}

const schema = z.object({
  url: z
    .url()
    .refine((value) => value.startsWith("https://") || value.startsWith("http://127.0.0.1"), {
      message: "Supabase 주소는 https:// 로 시작해야 해요",
    }),
  publishableKey: z.string().min(20),
});

/**
 * 환경 변수에서 Supabase 접속 정보를 읽는다. 값이 없거나 형식이 틀리면 null.
 * NEXT_PUBLIC_ 값은 빌드할 때 글자 그대로 바뀌므로 process.env.X 형태로만 읽는다.
 */
export function readSupabaseEnv(): SupabaseEnv | null {
  const parsed = schema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return parsed.success ? parsed.data : null;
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
