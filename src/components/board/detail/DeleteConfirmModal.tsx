"use client";

import { useId } from "react";
import { Modal } from "@/components/ui/Modal";

interface DeleteConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  /** 처리 중이면 버튼을 막는다 */
  pending: boolean;
  /** 삭제에 실패했을 때 사용자에게 보이는 안내 */
  error: string | null;
}

const CANCEL =
  "inline-flex min-h-11 items-center justify-center rounded-button border border-border-strong bg-bg-card px-5 text-body-sm font-bold text-text-primary hover:bg-bg-surface";
const CONFIRM =
  "inline-flex min-h-11 items-center justify-center rounded-button bg-error px-5 text-body-sm font-bold text-text-inverse hover:bg-error-strong disabled:opacity-60";

/** 글·댓글 삭제 확인 창. 되돌릴 수 없다는 것을 알리고, 실패하면 창 안에서 이유를 보여 준다. */
export function DeleteConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  pending,
  error,
}: DeleteConfirmModalProps) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={onClose} titleId={titleId} size="compact">
      {/* 오른쪽 위 닫기 버튼과 겹치지 않도록 제목 오른쪽을 비워 둔다 */}
      <h2 id={titleId} className="pr-20 text-h4 font-bold text-text-primary">
        {title}
      </h2>
      <p className="mt-2 text-body-sm text-text-secondary">{description}</p>
      {/* 알림 영역은 항상 두되, 오류가 없을 땐 높이를 차지하지 않는다 */}
      <p role="alert" className={error ? "mt-3 text-label text-error-strong" : undefined}>
        {error}
      </p>
      <div className="mt-6 flex justify-end gap-2.5">
        <button type="button" onClick={onClose} disabled={pending} className={CANCEL}>
          취소
        </button>
        <button type="button" onClick={onConfirm} disabled={pending} className={CONFIRM}>
          {pending ? "삭제하는 중…" : "삭제하기"}
        </button>
      </div>
    </Modal>
  );
}
