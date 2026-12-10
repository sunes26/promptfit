"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { loadBrowserClient } from "@/lib/me/useAccount";
import {
  REAUTH_ERROR_CODE,
  WITHDRAW_CONFIRM_TEXT,
  WITHDRAW_MESSAGES,
  WITHDRAW_PATH,
  WITHDRAW_REAUTH_PATH,
  isWithdrawConfirmed,
} from "@/lib/me/withdraw";

interface WithdrawFailure {
  message: string;
  /** 서버가 최근 로그인을 요구하면 true(재로그인 안내로 바꾼다). */
  reauth: boolean;
}

async function requestWithdraw(): Promise<WithdrawFailure | null> {
  try {
    const res = await fetch(WITHDRAW_PATH, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: WITHDRAW_CONFIRM_TEXT }),
    });
    if (res.ok) return null;
    const body = (await res.json().catch(() => null)) as { error?: { message?: string; code?: string } } | null;
    return {
      message: body?.error?.message ?? WITHDRAW_MESSAGES.server,
      reauth: body?.error?.code === REAUTH_ERROR_CODE,
    };
  } catch {
    return { message: WITHDRAW_MESSAGES.server, reauth: false };
  }
}

/** 회원 탈퇴. 되돌릴 수 없으므로 확인 글자를 직접 입력해야 눌린다. */
export function WithdrawCard() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = (): void => {
    if (busy) return;
    setOpen(false);
    setText("");
    setError(null);
    setNeedsReauth(false);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!isWithdrawConfirmed(text)) return;
    setBusy(true);
    setError(null);
    const failure = await requestWithdraw();
    if (failure) {
      setNeedsReauth(failure.reauth);
      setError(failure.reauth ? null : failure.message);
      setBusy(false);
      return;
    }
    // 서버에서 계정이 지워졌다. 이 브라우저의 로그인 흔적도 정리하고 처음 화면으로 보낸다.
    await loadBrowserClient()
      .then((supabase) => supabase.auth.signOut())
      .catch(() => undefined);
    router.replace("/");
    router.refresh();
  };

  return (
    <section aria-labelledby="settings-withdraw" className="rounded-card bg-pen-red-weak p-5 md:p-6">
      <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h2 id="settings-withdraw" className="text-body font-bold text-pen-red">
            회원 탈퇴
          </h2>
          <p className="mt-1 text-body-sm text-text-secondary">
            탈퇴하면 계정이 삭제되고 되돌릴 수 없어요. 작성한 글과 댓글은 &lsquo;탈퇴한 회원&rsquo;으로 남아요.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 shrink-0 items-center rounded-control border border-pen-red bg-bg-card px-4 text-body-sm font-semibold text-pen-red hover:bg-pen-red-weak"
        >
          회원 탈퇴
        </button>
      </div>
      <Modal open={open} onClose={close} title="정말 탈퇴할까요?">
        <form onSubmit={onSubmit} noValidate className="mt-4 flex flex-col gap-4">
          <ul className="list-disc space-y-1.5 pl-5 text-body-sm text-text-secondary">
            <li>계정과 추천·스크랩 기록이 삭제되고, 같은 계정으로 돌아올 수 없어요.</li>
            <li>쓴 글과 댓글은 지워지지 않고 &lsquo;탈퇴한 회원&rsquo;이 쓴 것으로 남아요. 지우고 싶은 글은 탈퇴 전에 직접 삭제해 주세요.</li>
            <li>계정에 저장된 학습 기록은 삭제돼요. 이 브라우저에 저장된 기록은 그대로 남아요.</li>
          </ul>
          <Input
            label={`확인을 위해 '${WITHDRAW_CONFIRM_TEXT}'를 입력해 주세요`}
            value={text}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
          />
          {needsReauth ? (
            // 시안 30-R(Figma 155:488): 최근 로그인이 아니면 재로그인 안내로 바꾼다(이메일·소셜 공통).
            <div role="alert" className="rounded-card bg-bg-surface p-4">
              <p className="text-body-sm font-bold text-text-primary">다시 로그인이 필요해요</p>
              <p className="mt-1 text-body-sm text-text-secondary">
                안전을 위해 로그인한 지 10분이 지나면 탈퇴할 수 없어요. 다시 로그인하면 이 화면으로 돌아와요.
              </p>
            </div>
          ) : (
            <p role="alert" className="min-h-5 text-caption text-pen-red">
              {error ?? ""}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={close} disabled={busy}>
              취소
            </Button>
            {needsReauth ? (
              <Button href={WITHDRAW_REAUTH_PATH} prefetch={false}>
                다시 로그인하기
              </Button>
            ) : (
              <button
                type="submit"
                disabled={!isWithdrawConfirmed(text) || busy}
                className="inline-flex min-h-11 items-center justify-center rounded-button bg-pen-red px-5 text-body-sm font-bold text-text-inverse disabled:pointer-events-none disabled:bg-bg-surface-2 disabled:text-text-secondary"
              >
                {busy ? "처리하는 중…" : "탈퇴하기"}
              </button>
            )}
          </div>
        </form>
      </Modal>
    </section>
  );
}
