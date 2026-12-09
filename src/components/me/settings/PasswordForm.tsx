"use client";

import { useState, type FormEvent } from "react";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/Button";
import { authErrorMessage, isValidPassword } from "@/lib/auth/rules";
import { loadBrowserClient } from "@/lib/me/useAccount";

const ERROR_ID = "password-form-error";

/** 비밀번호 변경. 이메일로 가입한 계정에만 보여 준다. */
export function PasswordForm() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = (): void => {
    setOpen(false);
    setPassword("");
    setConfirm("");
    setError(null);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!isValidPassword(password)) {
      setError("영문과 숫자를 섞어 8자 이상으로 만들어 주세요.");
      return;
    }
    if (password !== confirm) {
      setError("두 칸의 비밀번호가 달라요. 같은 비밀번호를 한 번 더 입력해 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supabase = await loadBrowserClient();
      const { error: e } = await supabase.auth.updateUser({ password });
      if (e) {
        setError(authErrorMessage(e.message));
        return;
      }
      close();
      setDone(true);
    } catch (e) {
      setError(authErrorMessage(e instanceof Error ? e.message : null));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setDone(false);
              setOpen(true);
            }}
          >
            비밀번호 변경
          </Button>
          <span className="text-caption text-text-secondary">이메일로 가입한 계정에만 보여요.</span>
        </div>
        <p role="status" aria-live="polite" className="min-h-5 text-caption text-teal-strong">
          {done ? "비밀번호를 바꿨어요." : ""}
        </p>
      </div>
    );
  }

  const errorLink = error ? { "aria-invalid": true as const, "aria-describedby": ERROR_ID } : {};
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <PasswordInput
        label="새 비밀번호"
        autoComplete="new-password"
        hint="영문과 숫자를 섞어 8자 이상"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        {...errorLink}
      />
      <PasswordInput
        label="새 비밀번호 확인"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        {...errorLink}
      />
      <p id={ERROR_ID} role="alert" className="min-h-5 text-caption text-pen-red">
        {error ?? ""}
      </p>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
        </Button>
        <Button variant="secondary" onClick={close} disabled={busy}>
          취소
        </Button>
      </div>
    </form>
  );
}
