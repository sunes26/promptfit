"use client";

import { Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ConsentFieldset, EMPTY_CONSENT, hasRequiredConsent, type ConsentValue } from "./ConsentFieldset";

const SAVE_FAILED = "동의를 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.";

/** 카카오·구글로 처음 로그인한 사람이 필수 동의를 마치는 폼. 취소하면 로그아웃하고 홈으로 간다. */
export function ConsentForm({ next }: { next: string }) {
  const router = useRouter();
  const [value, setValue] = useState<ConsentValue>(EMPTY_CONSENT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requiredOk = hasRequiredConsent(value);

  const onSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!requiredOk || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error: rpcError } = await createSupabaseBrowserClient().rpc("record_consent", {
        p_over14: true,
        p_terms: true,
        p_privacy: true,
        p_marketing: value.marketing,
      });
      if (rpcError) {
        setError(SAVE_FAILED);
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError(SAVE_FAILED);
    } finally {
      setBusy(false);
    }
  };

  const onCancel = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      await createSupabaseBrowserClient().auth.signOut();
      router.replace("/");
      router.refresh();
    } catch {
      setError("로그아웃하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <ConsentFieldset value={value} onChange={setValue} idPrefix="consent" />

      <p className="flex gap-2 rounded-card bg-bg-surface px-4 py-3 text-body-sm text-text-secondary">
        <Info size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
        필수 항목 3개에 모두 동의해야 시작할 수 있어요. 취소하면 로그아웃되고, 동의하기 전에는 글과 댓글을 쓸 수 없어요.
      </p>

      <p role="alert" className="min-h-5 text-caption text-pen-red">
        {error ?? ""}
      </p>
      <Button type="submit" size="lg" disabled={!requiredOk || busy}>
        {busy ? "처리하는 중…" : "동의하고 시작하기"}
      </Button>
      <Button type="button" variant="secondary" size="lg" disabled={busy} onClick={onCancel}>
        취소하고 나가기
      </Button>
    </form>
  );
}
