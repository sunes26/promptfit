"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Flag } from "lucide-react";

// 창은 처음 누를 때 내려받는다(가이드 첫 화면 자바스크립트를 늘리지 않는다).
const ErrorReportModal = dynamic(() => import("./ErrorReportModal").then((m) => m.ErrorReportModal), {
  ssr: false,
});

export interface ErrorReportButtonProps {
  guideId: string;
  guideTitle: string;
  path: string;
  lastVerified: string;
}

/** "정보가 틀렸어요" 버튼. 누르면 오류 제보 창이 열린다. */
export function ErrorReportButton({ guideId, guideTitle, path, lastVerified }: ErrorReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  return (
    <>
      <button
        type="button"
        data-feedback-trigger="guide"
        data-guide-id={guideId}
        aria-haspopup="dialog"
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
        onPointerEnter={() => setMounted(true)}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-button border border-border-strong bg-bg-card px-5 text-body-sm font-bold text-text-primary transition-colors hover:border-text-tertiary sm:min-h-11 sm:w-auto sm:rounded-control"
      >
        <Flag aria-hidden="true" strokeWidth={1.75} className="size-4" />
        정보가 틀렸어요
      </button>
      {mounted ? (
        <ErrorReportModal
          open={open}
          onClose={() => setOpen(false)}
          guideTitle={guideTitle}
          path={path}
          lastVerified={lastVerified}
        />
      ) : null}
    </>
  );
}
