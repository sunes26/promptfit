"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import type { AdminActionResult } from "@/lib/admin/types";

export interface ReasonActionButtonProps {
  /** 버튼 글자 */
  label: string;
  variant?: ButtonVariant;
  /** 대화상자 제목 */
  title: string;
  /** 무엇이 바뀌는지, 되돌릴 수 있는지 */
  description: string;
  confirmLabel?: string;
  /** 서버 액션. 반드시 'use server' 함수를 넘긴다. */
  action: (input: unknown) => Promise<AdminActionResult>;
  /** 액션에 그대로 넘길 값(대상 id·상태 등). 사유는 reasonKey 이름으로 합쳐 보낸다. */
  payload: Readonly<Record<string, unknown>>;
  reasonKey?: string;
  reasonRequired?: boolean;
  disabled?: boolean;
}

/**
 * 사유를 받아 서버 액션을 부르는 버튼. 파괴적 동작은 반드시 이 확인 대화상자를 거친다.
 * 결과는 낙관적으로 그리지 않고, 성공하면 서버 데이터를 다시 읽는다(router.refresh).
 */
export function ReasonActionButton({
  label,
  variant = "secondary",
  title,
  description,
  confirmLabel,
  action,
  payload,
  reasonKey = "reason",
  reasonRequired = true,
  disabled,
}: ReasonActionButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function close(): void {
    setOpen(false);
    setReason("");
    setError("");
  }

  function submit(): void {
    if (reasonRequired && reason.trim().length < 2) {
      setError("처리 사유를 2자 이상 적어 주세요.");
      return;
    }
    startTransition(async () => {
      const result = await action({ ...payload, [reasonKey]: reason });
      if (result.ok) {
        close();
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <>
      <Button type="button" variant={variant} disabled={disabled} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Modal open={open} onClose={close} title={title}>
        <p className="text-body-sm text-text-secondary">{description}</p>
        <div className="mt-4">
          <Textarea
            label={reasonRequired ? "처리 사유 (필수)" : "메모"}
            hint="감사 로그에 남아요."
            value={reason}
            maxLength={500}
            rows={3}
            error={error || undefined}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            취소
          </Button>
          <Button type="button" variant="primary" disabled={pending} onClick={submit}>
            {pending ? "처리 중…" : (confirmLabel ?? label)}
          </Button>
        </div>
      </Modal>
    </>
  );
}
