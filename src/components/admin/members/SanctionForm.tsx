"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { liftBanAction, applySanctionAction } from "@/lib/admin/actions/members";
import { BAN_DAYS, SANCTION_KIND_LABEL, banDaysLabel, type BanDays, type SanctionKind } from "./members-model";
import { cn } from "@/components/ui/cn";

const KINDS: readonly SanctionKind[] = ["warn", "write_ban"];

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-9 rounded-full border px-4 text-caption font-medium",
        selected
          ? "border-bg-inverse bg-bg-inverse text-text-inverse"
          : "border-border-strong bg-bg-card text-text-secondary hover:text-text-primary",
      )}
    >
      {children}
    </button>
  );
}

/** 제재 적용·해제. 사유 필수, 결과는 서버 데이터를 다시 읽어 보여 준다. */
export function SanctionForm({ userId, banned }: { userId: string; banned: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState<SanctionKind>("warn");
  const [days, setDays] = useState<BanDays>(3);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();

  function run(task: () => Promise<{ ok: true } | { ok: false; message: string }>, done: string): void {
    if (reason.trim().length < 2) {
      setError("사유를 2자 이상 적어 주세요.");
      return;
    }
    setError("");
    setNotice("");
    startTransition(async () => {
      const result = await task();
      if (result.ok) {
        setReason("");
        setNotice(done);
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="mb-2 text-caption font-bold text-text-secondary">제재 종류</p>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <Chip key={k} selected={kind === k} onClick={() => setKind(k)}>
              {SANCTION_KIND_LABEL[k]}
            </Chip>
          ))}
        </div>
      </div>
      {kind === "write_ban" ? (
        <div>
          <p className="mb-2 text-caption font-bold text-text-secondary">기간</p>
          <div className="flex flex-wrap gap-2">
            {BAN_DAYS.map((d) => (
              <Chip key={d} selected={days === d} onClick={() => setDays(d)}>
                {banDaysLabel(d)}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}
      <Textarea
        label="사유 (필수)"
        hint="제재 사유는 감사 로그에 남아요."
        value={reason}
        maxLength={500}
        rows={3}
        error={error || undefined}
        onChange={(e) => setReason(e.target.value)}
      />
      {notice ? (
        <p role="status" className="text-body-sm text-text-secondary">
          {notice}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => run(() => applySanctionAction({ userId, kind, days, reason }), "제재를 적용했어요.")}
        >
          {pending ? "처리 중…" : "제재 적용"}
        </Button>
        {banned ? (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => run(() => liftBanAction({ userId, reason }), "정지를 해제했어요.")}
          >
            제재 해제
          </Button>
        ) : null}
      </div>
    </div>
  );
}
