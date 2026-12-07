"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authErrorMessage, isValidEmail } from "@/lib/auth/rules";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthNotReady, OAuthButtons, OrEmail } from "./OAuthButtons";
import { PasswordInput } from "./PasswordInput";

/** 로그인: 카카오·구글, 또는 이메일+비밀번호 */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ready = readSupabaseEnv() !== null;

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
      router.push("/");
      router.refresh();
    } catch (e) {
      setError(authErrorMessage(e instanceof Error ? e.message : null));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AuthNotReady />
      <OAuthButtons verb="계속하기" onError={setError} />
      <OrEmail />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Input label="이메일" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!ready} />
        <PasswordInput label="비밀번호" autoComplete="current-password" placeholder="비밀번호 입력" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!ready} />
        <p role="alert" className="min-h-5 text-caption text-pen-red">
          {error ?? ""}
        </p>
        <Button type="submit" size="lg" disabled={!ready || busy}>
          {busy ? "로그인하는 중…" : "로그인"}
        </Button>
      </form>
      <p className="mt-5 flex flex-wrap items-center gap-2 text-body-sm text-text-secondary">
        <span>처음이면</span>
        <Link href="/signup" className="text-accent underline underline-offset-4">
          회원가입
        </Link>
      </p>
    </>
  );
}
