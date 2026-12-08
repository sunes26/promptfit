"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui/cn";
import { buildSummaryText } from "./summary-text";

type CopyStatus = "idle" | "copied" | "failed";

const STATUS_RESET_MS = 2000;

const COPY_LABEL: Record<CopyStatus, string> = {
  idle: "핵심 요약 복사",
  copied: "복사됨",
  failed: "복사하지 못했어요",
};

const BUTTON_BASE =
  "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-button border px-3 md:px-[18px] text-[0.875rem] font-bold leading-none transition-colors";

interface DetailActionsProps {
  title: string;
  bullets: readonly string[];
  weeklyHref: string;
}

/** 저장(화면 안 상태만) · 요약 복사 · 주간 전체소식 링크. 상호작용이 있는 이 부분만 클라이언트다. */
export function DetailActions({ title, bullets, weeklyHref }: DetailActionsProps) {
  const [saved, setSaved] = useState(false);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  async function handleCopy() {
    let next: CopyStatus = "copied";
    try {
      if (!navigator.clipboard?.writeText) throw new Error("클립보드를 쓸 수 없는 환경이에요.");
      await navigator.clipboard.writeText(buildSummaryText(title, bullets));
    } catch (error) {
      console.error("[news] 요약 복사 실패", error);
      next = "failed";
    }
    setCopyStatus(next);
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCopyStatus("idle"), STATUS_RESET_MS);
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 border-t border-border-default pt-3 md:pt-6">
      <button
        type="button"
        aria-pressed={saved}
        onClick={() => setSaved((prev) => !prev)}
        className={cn(
          BUTTON_BASE,
          "flex-1 md:flex-none",
          saved
            ? "border-accent-border bg-accent-weak text-accent-strong"
            : "border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface md:border-transparent md:bg-bg-surface md:hover:bg-bg-surface-2",
        )}
      >
        {saved ? "저장됨" : "저장하기"}
      </button>
      <button
        type="button"
        onClick={handleCopy}
        className={cn(
          BUTTON_BASE,
          "flex-1 md:flex-none",
          copyStatus === "failed"
            ? "border-error/40 bg-error-weak text-error-strong"
            : "border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface md:border-transparent md:bg-bg-surface md:hover:bg-bg-surface-2",
        )}
      >
        {COPY_LABEL[copyStatus]}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copyStatus === "copied" ? "요약을 복사했어요." : copyStatus === "failed" ? "요약을 복사하지 못했어요." : ""}
      </span>
      <Link
        href={weeklyHref}
        className={cn(
          BUTTON_BASE,
          "order-last w-full border-[1.5px] border-accent text-accent hover:bg-accent-weak md:order-none md:ml-auto md:w-auto md:border md:border-border-strong md:bg-bg-card md:text-text-primary md:hover:bg-bg-surface",
        )}
      >
        주간 전체소식 보기
      </Link>
    </div>
  );
}
