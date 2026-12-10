"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authErrorMessage, isValidPassword, NICKNAME_MAX, NICKNAME_MIN, validateSignup, type SignupErrors, type SignupInput } from "@/lib/auth/rules";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ConsentFieldset, hasRequiredConsent, type ConsentValue } from "./ConsentFieldset";
import { AuthNotReady, OAuthButtons, OrEmail } from "./OAuthButtons";
import { PasswordInput } from "./PasswordInput";
import { rememberConsent } from "@/app/signup/actions";

const EMPTY: SignupInput = {
  email: "",
  password: "",
  passwordConfirm: "",
  nickname: "",
  over14: false,
  terms: false,
  privacy: false,
};

/** 회원가입: 카카오·구글, 또는 이메일. 만 14세 이상·약관·개인정보 동의는 필수, 마케팅은 선택. */
export function SignupForm() {
  const [form, setForm] = useState<SignupInput>(EMPTY);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const ready = readSupabaseEnv() !== null;

  const set = <K extends keyof SignupInput>(key: K, value: SignupInput[K]): void => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const consent: ConsentValue = { over14: form.over14, terms: form.terms, privacy: form.privacy, marketing };
  const setConsent = (next: ConsentValue): void => {
    setForm((prev) => ({ ...prev, over14: next.over14, terms: next.terms, privacy: next.privacy }));
    setMarketing(next.marketing);
  };
  const requiredOk = hasRequiredConsent(consent);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const found = validateSignup(form);
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      const { error } = await createSupabaseBrowserClient().auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
          data: { nickname: form.nickname.trim(), marketing_opt_in: marketing, over14: true, terms: true, privacy: true },
        },
      });
      if (error) {
        setServerError(authErrorMessage(error.message));
        return;
      }
      setSentTo(form.email.trim());
    } catch (e) {
      setServerError(authErrorMessage(e instanceof Error ? e.message : null));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <div role="status" className="rounded-card border border-border-default bg-bg-card p-6">
        <h2 className="text-h4 font-semibold text-text-primary">메일함을 확인해 주세요</h2>
        <p className="mt-2 text-body text-text-secondary">
          {sentTo}로 가입 확인 메일을 보냈어요. 메일 속 링크를 누르면 가입이 끝나요. 메일이 안 보이면 스팸함도 확인해 주세요.
        </p>
        <Button href="/" variant="secondary" className="mt-5">
          홈으로
        </Button>
      </div>
    );
  }

  const passwordOk = form.password.length > 0 && isValidPassword(form.password);

  return (
    <>
      <AuthNotReady />
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Input label="이메일" type="email" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={(e) => set("email", e.target.value)} error={errors.email} disabled={!ready} required />
        <PasswordInput
          label="비밀번호"
          autoComplete="new-password"
          placeholder="영문·숫자 포함 8자 이상"
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
          error={errors.password}
          hint={passwordOk ? "영문·숫자 포함 8자 이상: 조건을 지켰어요" : "영문·숫자 포함 8자 이상"}
          disabled={!ready}
          required
        />
        <PasswordInput label="비밀번호 확인" autoComplete="new-password" value={form.passwordConfirm} onChange={(e) => set("passwordConfirm", e.target.value)} error={errors.passwordConfirm} disabled={!ready} required />
        <Input
          label="닉네임"
          placeholder={`커뮤니티에 보이는 이름 (${NICKNAME_MIN}~${NICKNAME_MAX}자)`}
          maxLength={NICKNAME_MAX}
          value={form.nickname}
          onChange={(e) => set("nickname", e.target.value)}
          error={errors.nickname}
          disabled={!ready}
          required
        />

        <ConsentFieldset value={consent} onChange={setConsent} errors={errors} disabled={!ready} />

        <p className="flex gap-2 rounded-card bg-bg-surface px-4 py-3 text-body-sm text-text-secondary">
          <Info size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
          왜 만 14세 이상만 가입하나요? 만 14세 미만은 보호자 동의가 필요해서 지금은 가입을 받지 않아요. 가이드와 강의 글은 가입하지 않아도 모두 읽을 수 있어요.
        </p>

        <p role="alert" className="min-h-5 text-caption text-pen-red">
          {serverError ?? ""}
        </p>
        <Button type="submit" size="lg" disabled={!ready || busy}>
          {busy ? "가입하는 중…" : "가입하기"}
        </Button>
      </form>
      <OrEmail label="또는 소셜 계정으로" />
      <OAuthButtons
        verb="시작하기"
        onError={setServerError}
        disabled={!requiredOk}
        beforeStart={() => rememberConsent(marketing)}
      />
      {!requiredOk ? (
        <p className="mt-2 text-caption text-text-tertiary">필수 항목에 동의하면 카카오·구글로 시작할 수 있어요.</p>
      ) : null}
      <p className="mt-5 flex flex-wrap items-center gap-2 text-body-sm text-text-secondary">
        <span>이미 계정이 있으면</span>
        <Link href="/login" className="text-accent underline underline-offset-4">
          로그인
        </Link>
      </p>
    </>
  );
}
