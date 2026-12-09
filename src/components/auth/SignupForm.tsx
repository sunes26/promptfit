"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { authErrorMessage, isValidPassword, NICKNAME_MAX, NICKNAME_MIN, validateSignup, type SignupErrors, type SignupInput } from "@/lib/auth/rules";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AuthNotReady, OAuthButtons, OrEmail } from "./OAuthButtons";
import { PasswordInput } from "./PasswordInput";

const EMPTY: SignupInput = {
  email: "",
  password: "",
  passwordConfirm: "",
  nickname: "",
  over14: false,
  terms: false,
  privacy: false,
};

type Consent = "over14" | "terms" | "privacy";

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
  const allChecked = form.over14 && form.terms && form.privacy && marketing;
  const toggleAll = (checked: boolean): void => {
    setForm((prev) => ({ ...prev, over14: checked, terms: checked, privacy: checked }));
    setMarketing(checked);
  };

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
          data: { nickname: form.nickname.trim(), marketing_opt_in: marketing },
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
  const consents: readonly { key: Consent; label: string; link?: { href: string; text: string } }[] = [
    { key: "over14", label: "만 14세 이상입니다 (필수)" },
    { key: "terms", label: "이용약관 동의 (필수)", link: { href: "/terms", text: "이용약관 보기" } },
    { key: "privacy", label: "개인정보 수집·이용 동의 (필수)", link: { href: "/privacy", text: "개인정보 처리 내용 보기" } },
  ];

  return (
    <>
      <AuthNotReady />
      <OAuthButtons verb="시작하기" onError={setServerError} />
      <OrEmail />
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

        <fieldset className="mt-2 flex flex-col" disabled={!ready}>
          <legend className="sr-only">약관 동의</legend>
          <Checkbox label={<span className="font-semibold">전체 동의</span>} checked={allChecked} onChange={(e) => toggleAll(e.target.checked)} />
          <div className="my-1 h-px bg-border-default" />
          {consents.map((c) => (
            <div key={c.key}>
              <div className="flex items-center justify-between gap-3">
                <Checkbox
                  label={c.label}
                  checked={form[c.key]}
                  onChange={(e) => set(c.key, e.target.checked)}
                  aria-invalid={errors[c.key] ? true : undefined}
                  aria-describedby={errors[c.key] ? `signup-${c.key}-error` : undefined}
                />
                {c.link ? (
                  <Link href={c.link.href} target="_blank" rel="noopener noreferrer" className="shrink-0 text-caption text-accent underline underline-offset-4">
                    {c.link.text}
                  </Link>
                ) : null}
              </div>
              {errors[c.key] ? (
                <p id={`signup-${c.key}-error`} role="alert" className="mb-1 text-caption text-pen-red">
                  {errors[c.key]}
                </p>
              ) : null}
            </div>
          ))}
          <Checkbox label="마케팅 정보 수신 (선택)" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
        </fieldset>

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
      <p className="mt-5 flex flex-wrap items-center gap-2 text-body-sm text-text-secondary">
        <span>이미 계정이 있으면</span>
        <Link href="/login" className="text-accent underline underline-offset-4">
          로그인
        </Link>
      </p>
    </>
  );
}
