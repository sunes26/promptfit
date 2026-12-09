"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { NICKNAME_MAX, NICKNAME_MIN, isValidNickname } from "@/lib/auth/rules";
import {
  NICKNAME_COOLDOWN_DAYS,
  canChangeNickname,
  formatDotDate,
  nextNicknameChangeAt,
  nicknameErrorMessage,
  type Account,
} from "@/lib/me/account";
import { loadBrowserClient } from "@/lib/me/useAccount";

interface NicknameFormProps {
  account: Account;
  onChanged: (changes: Pick<Account, "nickname" | "nicknameChangedAt">) => void;
}

function hintText(account: Account, allowed: boolean): string {
  const base = `${NICKNAME_MIN}~${NICKNAME_MAX}자 · ${NICKNAME_COOLDOWN_DAYS}일에 한 번 바꿀 수 있어요.`;
  const last = formatDotDate(account.nicknameChangedAt);
  if (!last) return base;
  if (allowed) return `${base} 마지막 변경일: ${last}`;
  const next = formatDotDate(nextNicknameChangeAt(account.nicknameChangedAt)?.toISOString());
  return `${base} 마지막 변경일: ${last}. ${next ?? ""}부터 다시 바꿀 수 있어요.`;
}

/** 닉네임 변경. 30일 간격은 DB도 한 번 더 막는다. */
export function NicknameForm({ account, onChanged }: NicknameFormProps) {
  const [value, setValue] = useState(account.nickname);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const allowed = canChangeNickname(account.nicknameChangedAt);
  const unchanged = value.trim() === account.nickname;

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setDone(false);
    const nickname = value.trim();
    if (!isValidNickname(nickname)) {
      setError(`닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자로 정해 주세요.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supabase = await loadBrowserClient();
      const { error: e } = await supabase.from("profiles").update({ nickname }).eq("id", account.id);
      if (e) {
        setError(nicknameErrorMessage(e));
        return;
      }
      // 헤더의 닉네임이 가입 때 값(user_metadata)을 먼저 읽으므로 같이 맞춰 둔다. 실패해도 변경은 끝난 것이다.
      await supabase.auth.updateUser({ data: { nickname } }).catch(() => undefined);
      onChanged({ nickname, nicknameChangedAt: new Date().toISOString() });
      setValue(nickname);
      setDone(true);
    } catch {
      setError(nicknameErrorMessage(null));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <Input
          label="닉네임"
          value={value}
          maxLength={NICKNAME_MAX}
          autoComplete="nickname"
          disabled={!allowed || busy}
          error={error ?? undefined}
          hint={hintText(account, allowed)}
          fieldClassName="min-w-0 flex-1"
          onChange={(e) => {
            setValue(e.target.value);
            setDone(false);
            setError(null);
          }}
        />
        <Button type="submit" disabled={!allowed || busy || unchanged} className="mt-[26px] shrink-0">
          {busy ? "바꾸는 중…" : "변경"}
        </Button>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-caption text-teal-strong">
        {done ? "닉네임을 바꿨어요." : ""}
      </p>
    </form>
  );
}
