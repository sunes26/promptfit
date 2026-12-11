"use client";

import { RotateCcw } from "lucide-react";
import { useId } from "react";
import { cn } from "@/components/ui/cn";
import { CONTROL_BASE, controlBorder } from "@/components/ui/Field";
import { VAULT_LIMITS } from "@/lib/vault/types";

export type BodyView = "edited" | "original";

export interface BodyFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** 저장할 때의 원문. 직접 쓴 것은 null */
  original: string | null;
  view: BodyView;
  onViewChange: (view: BodyView) => void;
  onRevert: () => void;
}

const SEGMENT = "min-h-11 flex-1 rounded-control px-4 text-body-sm font-bold transition-colors";

interface ToggleProps {
  view: BodyView;
  /** 수정본이 원본과 같으면 바꿀 것이 없어 비활성 */
  disabled: boolean;
  onChange: (view: BodyView) => void;
}

function VersionToggle({ view, disabled, onChange }: ToggleProps) {
  return (
    <div role="group" aria-label="본문 보기" className="flex rounded-button bg-bg-surface p-1">
      {(["original", "edited"] as const).map((key) => {
        const selected = view === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChange(key)}
            className={cn(
              SEGMENT,
              selected ? "bg-bg-card text-text-primary shadow-card" : "text-text-secondary hover:text-text-primary",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            {key === "original" ? "원본" : "수정본"}
          </button>
        );
      })}
    </div>
  );
}

/** 원본/수정본 토글 + 본문 편집칸 + 되돌리기 + 빈칸 안내와 글자 수. 원본은 읽기 전용 글자로만 보인다. */
export function BodyField({ value, onChange, original, view, onViewChange, onRevert }: BodyFieldProps) {
  const id = useId();
  const hasOriginal = original !== null;
  const edited = hasOriginal && original !== value;
  const showingOriginal = hasOriginal && view === "original";
  return (
    <div className="flex flex-col gap-3">
      {hasOriginal ? (
        <>
          <VersionToggle view={showingOriginal ? "original" : "edited"} disabled={!edited && !showingOriginal} onChange={onViewChange} />
          <p className="text-caption text-text-secondary">
            원본은 그대로 두고 수정본만 고쳐요. 원본을 누르면 처음 저장한 글을 읽기 전용으로 볼 수 있어요.
          </p>
        </>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-label font-bold text-text-primary">
          본문{showingOriginal ? <span className="ml-1.5 font-normal text-text-secondary">원본 · 읽기 전용</span> : null}
        </label>
        {edited && !showingOriginal ? (
          <button
            type="button"
            onClick={onRevert}
            className="inline-flex min-h-11 items-center gap-1 text-label font-bold text-accent-strong hover:underline"
          >
            <RotateCcw aria-hidden="true" size={14} />
            원본으로 되돌리기
          </button>
        ) : null}
      </div>
      {showingOriginal ? (
        <textarea
          id={id}
          readOnly
          value={original}
          rows={10}
          className={cn(CONTROL_BASE, controlBorder(false), "min-h-64 resize-y bg-bg-surface px-4 py-3 leading-[1.7]")}
        />
      ) : (
        <textarea
          id={id}
          value={value}
          maxLength={VAULT_LIMITS.body}
          onChange={(e) => onChange(e.target.value)}
          rows={10}
          className={cn(CONTROL_BASE, controlBorder(false), "min-h-64 resize-y px-4 py-3 leading-[1.7]")}
        />
      )}
      <div className="flex items-start justify-between gap-3 text-label text-text-secondary">
        <p>{"{ }"} 또는 [ ]로 감싼 말은 빈칸이 돼요.</p>
        <p className="shrink-0">
          {value.length.toLocaleString("ko-KR")}자 / {VAULT_LIMITS.body.toLocaleString("ko-KR")}
        </p>
      </div>
    </div>
  );
}
