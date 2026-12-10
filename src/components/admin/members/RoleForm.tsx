"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { setRoleAction } from "@/lib/admin/actions/members";
import { Chip } from "./SanctionForm";
import { MEMBER_ROLES, roleLabel } from "./members-model";

/** 권한 변경(관리자 전용). 사유 필수. */
export function RoleForm({ userId, role }: { userId: string; role: string }) {
  const router = useRouter();
  const [next, setNext] = useState(role);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(): void {
    if (reason.trim().length < 2) {
      setError("사유를 2자 이상 적어 주세요.");
      return;
    }
    setError("");
    startTransition(async () => {
      const result = await setRoleAction({ userId, role: next, reason });
      if (result.ok) {
        setReason("");
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <section aria-label="권한 변경" className="flex flex-col gap-3 border-t border-border-default pt-4">
      <p className="text-caption font-bold text-text-secondary">권한</p>
      <div className="flex flex-wrap gap-2">
        {MEMBER_ROLES.map((r) => (
          <Chip key={r} selected={next === r} onClick={() => setNext(r)}>
            {roleLabel(r)}
          </Chip>
        ))}
      </div>
      {next !== role ? (
        <>
          <Textarea
            label="변경 사유 (필수)"
            hint="감사 로그에 남아요."
            value={reason}
            maxLength={500}
            rows={2}
            error={error || undefined}
            onChange={(e) => setReason(e.target.value)}
          />
          <div>
            <Button type="button" variant="secondary" disabled={pending} onClick={submit}>
              {pending ? "처리 중…" : "권한 변경"}
            </Button>
          </div>
        </>
      ) : null}
    </section>
  );
}
