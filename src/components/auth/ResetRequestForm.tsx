"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { isValidEmail } from "@/lib/auth/rules";
import { RESET_MESSAGES, RESET_REQUEST_PATH } from "@/lib/auth/password-reset";

const ERROR_ID = "reset-request-error";
const LINK = "text-accent underline underline-offset-4";

/** 요청이 받아들여지면 null, 아니면 화면에 보일 문구 */
async function requestMessage(email: string): Promise<string | null> {
  const res = await fetch(RESET_REQUEST_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (res.ok) return null;
  const body = (await res.json().catch(() => null)) as { error?: { message?: unknown } } | null;
  const message = body?.error?.message;
  return typeof message === "string" ? message : RESET_MESSAGES.failed;
}

/** 비밀번호 재설정 메일 요청. 보낸 뒤에는 계정이 있는지와 상관없이 같은 안내를 보여 준다. */
export function ResetRequestForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError(RESET_MESSAGES.invalidEmail);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const message = await requestMessage(email.trim());
      if (message) setError(message);
      else setSent(true);
    } catch {
      setError(RESET_MESSAGES.failed);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="rounded-card border border-border-default bg-bg-card p-6">
        <h1 className="text-h4 font-semibold text-text-primary">메일함을 확인해 주세요</h1>
        <p className="mt-2 text-body text-text-secondary">
          입력한 주소로 가입한 계정이 있으면 재설정 링크를 보냈어요. 몇 분 안에 오지 않으면 스팸함도 확인해 주세요.
        </p>
        <Link href="/login" className={`${LINK} mt-5 inline-block text-body-sm`}>
          로그인으로 돌아가기
        </Link>
      </div>
    );
  }

  const errorLink = error ? { "aria-invalid": true as const, "aria-describedby": ERROR_ID } : {};
  return (
    <>
      <h1 className="mb-2 text-h1 font-bold text-text-primary">비밀번호 다시 만들기</h1>
      <p className="mb-6 text-body text-text-secondary">
        가입할 때 쓴 이메일을 입력하면 비밀번호를 다시 만드는 링크를 보내 드려요.
      </p>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Input label="이메일" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} {...errorLink} />
        <p className="flex gap-2 rounded-card bg-bg-surface px-4 py-3 text-body-sm text-text-secondary">
          <Info size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
          카카오·구글로 가입했다면 비밀번호 없이 그 버튼으로 로그인하면 돼요.
        </p>
        <p id={ERROR_ID} role="alert" className="min-h-5 text-caption text-pen-red">
          {error ?? ""}
        </p>
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "보내는 중…" : "재설정 링크 받기"}
        </Button>
      </form>
      <p className="mt-5 text-body-sm">
        <Link href="/login" className={LINK}>
          로그인으로 돌아가기
        </Link>
      </p>
    </>
  );
}
