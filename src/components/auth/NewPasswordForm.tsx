"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { authErrorMessage, isValidPassword, PASSWORD_MIN, PASSWORD_MISMATCH_MESSAGE } from "@/lib/auth/rules";
import { RESET_REQUEST_PAGE } from "@/lib/auth/password-reset";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PasswordInput } from "./PasswordInput";

const ERROR_ID = "new-password-error";
const LINK = "text-accent underline underline-offset-4";
const WEAK_MESSAGE = `영문과 숫자를 섞어 ${PASSWORD_MIN}자 이상으로 만들어 주세요.`;

type Phase = "checking" | "none" | "ready" | "done";

/** 재설정 링크로 돌아온 뒤 새 비밀번호를 정한다. 링크를 거치지 않아 세션이 없으면 만료 안내를 보여 준다. */
export function NewPasswordForm() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    createSupabaseBrowserClient()
      .auth.getUser()
      .then(({ data }) => {
        if (alive) setPhase(data.user ? "ready" : "none");
      })
      .catch(() => {
        if (alive) setPhase("none");
      });
    return () => {
      alive = false;
    };
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!isValidPassword(password)) {
      setError(WEAK_MESSAGE);
      return;
    }
    if (password !== confirm) {
      setError(PASSWORD_MISMATCH_MESSAGE);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: e } = await createSupabaseBrowserClient().auth.updateUser({ password });
      if (e) {
        setError(authErrorMessage(e.message));
        return;
      }
      setPhase("done");
      router.push("/");
      router.refresh();
    } catch (e) {
      setError(authErrorMessage(e instanceof Error ? e.message : null));
    } finally {
      setBusy(false);
    }
  };

  if (phase === "checking") {
    return (
      <p role="status" className="text-body-sm text-text-secondary">
        확인하는 중…
      </p>
    );
  }

  if (phase === "none") {
    return (
      <div role="status" className="rounded-card border border-border-default bg-bg-card p-6">
        <h1 className="text-h4 font-semibold text-text-primary">링크가 만료됐거나 이미 사용됐어요.</h1>
        <p className="mt-2 text-body text-text-secondary">재설정 링크를 다시 받아 주세요.</p>
        <Link href={RESET_REQUEST_PAGE} className={`${LINK} mt-5 inline-block text-body-sm`}>
          재설정 링크 다시 받기
        </Link>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <p role="status" className="text-body text-teal-strong">
        비밀번호를 바꿨어요.
      </p>
    );
  }

  const errorLink = error ? { "aria-invalid": true as const, "aria-describedby": ERROR_ID } : {};
  return (
    <>
      <h1 className="mb-2 text-h1 font-bold text-text-primary">새 비밀번호 정하기</h1>
      <p className="mb-6 text-body text-text-secondary">
        앞으로 로그인할 때 쓸 새 비밀번호를 입력해 주세요. 영문과 숫자를 섞어 8자 이상으로 만들어 주세요.
      </p>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <PasswordInput label="새 비밀번호" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} {...errorLink} />
        <PasswordInput label="새 비밀번호 확인" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} {...errorLink} />
        <p className="flex gap-2 rounded-card bg-bg-surface px-4 py-3 text-body-sm text-text-secondary">
          <Info size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>
            링크가 만료됐다면{" "}
            <Link href={RESET_REQUEST_PAGE} className={LINK}>
              재설정 링크를 다시 받아
            </Link>{" "}
            주세요.
          </span>
        </p>
        <p id={ERROR_ID} role="alert" className="min-h-5 text-caption text-pen-red">
          {error ?? ""}
        </p>
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
        </Button>
      </form>
    </>
  );
}
