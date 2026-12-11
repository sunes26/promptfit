"use client";

import { Check } from "lucide-react";
import type { SaveStatus } from "./use-autosave";

export interface SaveStatusLineProps {
  status: SaveStatus;
  mode: "member" | "guest";
  /** 아직 만들기 전인 새 프롬프트 */
  unsaved: boolean;
  error: string | null;
  blocker: string | null;
  onRetry: () => void;
}

/** 저장 위치와 자동 저장 상태 한 칸. 실패하면 이유와 다시 시도 버튼을 보인다. */
export function SaveStatusLine({ status, mode, unsaved, error, blocker, onRetry }: SaveStatusLineProps) {
  if (status === "error") {
    return (
      <span role="alert" className="inline-flex flex-wrap items-center gap-x-2 text-error-strong">
        <span>{error ?? "저장하지 못했어요."}</span>
        <button type="button" onClick={onRetry} className="inline-flex min-h-11 items-center font-bold underline underline-offset-2">
          다시 시도
        </button>
      </span>
    );
  }
  if (blocker) return <span role="status">{blocker}</span>;
  if (status === "saving") return <span role="status">저장하는 중…</span>;
  if (unsaved) return <span role="status">본문을 쓰면 저장돼요.</span>;
  return (
    <span role="status" className="inline-flex items-center gap-1 font-medium text-accent-strong">
      <Check aria-hidden="true" size={14} />
      {mode === "member" ? "계정에 저장됨" : "이 브라우저에 저장됨"}
    </span>
  );
}
