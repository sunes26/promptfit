"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authErrorMessage, isValidEmail, nextFromSearch, SIGNUP_BLOCKED_MESSAGE } from "@/lib/auth/rules";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthNotReady, OAuthButtons, OrEmail } from "./OAuthButtons";
import { PasswordInput } from "./PasswordInput";

const ERROR_ID = "login-error";

const noSubscribe = () => () => {};
const blockedFromUrl = () => new URLSearchParams(window.location.search).get("error") === "signup";
const onClient = () => true;
const onServer = () => false;

/** 로그인: 카카오·구글, 또는 이메일+비밀번호 */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  // 소셜 가입이 거절되면 /auth/callback이 ?error=signup 으로 보낸다. 서버 렌더에서는 없다고 본다.
  const signupBlocked = useSyncExternalStore(noSubscribe, blockedFromUrl, () => false);
  const [busy, setBusy] = useState(false);
  const ready = readSupabaseEnv() !== null;
  // 서버가 그린 화면에서는 버튼을 꺼 둔다. 스크립트가 붙기 전에 누르면 브라우저 기본 제출(GET /login)이
  // 주소의 ?next=를 지워, 로그인 뒤 원래 보던 곳이 아니라 홈으로 가게 된다.
  const hydrated = useSyncExternalStore(noSubscribe, onClient, onServer);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!isValidEmail(email) || password.length === 0) {
      setError("이메일과 비밀번호를 모두 입력해 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: e } = await createSupabaseBrowserClient().auth.signInWithPassword({ email: email.trim(), password });
      if (e) {
        setError(authErrorMessage(e.message));
        return;
      }
      // 글쓰기 같은 곳에서 넘어왔으면 그 자리로 돌려보낸다(사이트 안 경로만).
      router.push(nextFromSearch(window.location.search));
      router.refresh();
    } catch (e) {
      setError(authErrorMessage(e instanceof Error ? e.message : null));
    } finally {
      setBusy(false);
    }
  };

  // 오류가 있으면 두 입력칸 모두 오류 문구와 연결한다(오류 문구는 폼 아래 한 곳).
  const errorLink = error ? { "aria-invalid": true as const, "aria-describedby": ERROR_ID } : {};

  return (
    <>
      <AuthNotReady />
      <OAuthButtons verb="계속하기" onError={setError} />
      <OrEmail />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Input label="이메일" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!ready} {...errorLink} />
        <PasswordInput label="비밀번호" autoComplete="current-password" placeholder="비밀번호 입력" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!ready} {...errorLink} />
        <p id={ERROR_ID} role="alert" className="min-h-5 text-caption text-pen-red">
          {error ?? (signupBlocked ? SIGNUP_BLOCKED_MESSAGE : "")}
        </p>
        <Button type="submit" size="lg" disabled={!ready || !hydrated || busy}>
          {busy ? "로그인하는 중…" : "로그인"}
        </Button>
      </form>
      <p className="mt-4 text-body-sm">
        <Link href="/login/reset" className="text-accent underline underline-offset-4">
          비밀번호를 잊었어요
        </Link>
      </p>
      <p className="mt-5 flex flex-wrap items-center gap-2 text-body-sm text-text-secondary">
        <span>처음이면</span>
        <Link href="/signup" className="text-accent underline underline-offset-4">
          회원가입
        </Link>
      </p>
    </>
  );
}
