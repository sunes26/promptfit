"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      className="min-h-10 rounded-button border border-border-strong bg-bg-card px-5 text-body-sm font-medium text-text-primary hover:bg-bg-surface disabled:opacity-60"
    >
      {pending ? "불러오는 중" : "새로고침"}
    </button>
  );
}
