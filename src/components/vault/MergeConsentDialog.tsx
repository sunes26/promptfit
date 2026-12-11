"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

interface MergeConsentDialogProps {
  open: boolean;
  /** 이 브라우저에 있는 항목 수 */
  count: number;
  /** 옮기는 중이면 버튼을 막는다 */
  pending: boolean;
  onMerge: () => void;
  onClear: () => void;
  /** 나중에 버튼, Esc, 바깥 클릭, 닫기 버튼 모두 이쪽으로 온다 */
  onLater: () => void;
}

/** 로그인 직후 이 브라우저에 있던 항목을 계정으로 옮길지 묻는 창. */
export function MergeConsentDialog({ open, count, pending, onMerge, onClear, onLater }: MergeConsentDialogProps) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={pending ? () => undefined : onLater} titleId={titleId} size="compact">
      {/* 오른쪽 위 닫기 버튼과 겹치지 않도록 제목 오른쪽을 비워 둔다 */}
      <h2 id={titleId} className="pr-20 text-h4 font-bold text-text-primary">
        이 브라우저에 저장된 프롬프트 {count}개를 내 계정으로 옮길까요?
      </h2>
      <p className="mt-2 text-body-sm text-text-secondary">
        옮기면 어느 기기에서든 볼 수 있어요. 나중에를 고르면 이 브라우저에 그대로 두고, 다음에 로그인할 때 다시 물어요.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <Button variant="ghost" onClick={onLater} disabled={pending}>
          나중에
        </Button>
        <Button variant="secondary" onClick={onClear} disabled={pending}>
          이 브라우저에서 지우기
        </Button>
        <Button variant="primary" onClick={onMerge} disabled={pending}>
          {pending ? "옮기는 중…" : "옮기기"}
        </Button>
      </div>
    </Modal>
  );
}
