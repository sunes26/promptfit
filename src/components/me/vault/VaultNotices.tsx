"use client";

import { CircleAlert, CircleCheck, CircleDot } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export const LOGIN_HREF = `/login?next=${encodeURIComponent("/me/prompts")}`;

/** 회원: 보관함이 계정에 저장된다는 한 줄. */
export function AccountSyncLine() {
  return (
    <p className="flex items-start gap-2 text-body-sm text-text-secondary">
      <CircleCheck aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-accent" />
      <span>계정에 저장됨 · 다른 기기에서도 이어서 볼 수 있어요.</span>
    </p>
  );
}

/** 비회원: 이 브라우저에만 저장된다는 파란 안내 상자와 로그인 버튼. */
export function GuestNotice() {
  return (
    <section
      aria-label="저장 위치 안내"
      className="flex flex-col gap-4 rounded-card border border-accent-border bg-accent-weak p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:px-6 md:py-5"
    >
      <div className="flex min-w-0 items-start gap-3">
        <CircleDot aria-hidden="true" size={20} className="mt-1 shrink-0 text-accent-strong" />
        <div className="min-w-0">
          <p className="text-body-sm font-bold text-text-primary">지금은 이 브라우저에만 저장돼 있어요</p>
          <p className="mt-0.5 text-caption text-text-secondary">
            브라우저 기록을 지우거나 다른 기기에서 열면 보이지 않아요. 로그인하면 계정에 옮겨 두어 기기를 바꿔도 이어서 쓸 수 있어요.
          </p>
        </div>
      </div>
      <Button href={LOGIN_HREF} variant="dark" className="shrink-0 max-md:w-full">
        로그인하고 이어 쓰기
      </Button>
    </section>
  );
}

/** 회원: 이 브라우저에 아직 계정으로 옮기지 못한 프롬프트가 남아 있다는 안내와 다시 옮기기 버튼. */
export function PendingLocalNotice({ count, onRetry }: { count: number; onRetry: () => Promise<void> }) {
  const [running, setRunning] = useState(false);
  async function retry(): Promise<void> {
    setRunning(true);
    try {
      await onRetry();
    } finally {
      setRunning(false);
    }
  }
  return (
    <section
      aria-label="옮기지 못한 프롬프트 안내"
      className="flex flex-col gap-4 rounded-card border border-accent-border bg-accent-weak p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:px-6 md:py-5"
    >
      <div className="flex min-w-0 items-start gap-3">
        <CircleDot aria-hidden="true" size={20} className="mt-1 shrink-0 text-accent-strong" />
        <p className="text-body-sm font-bold text-text-primary">이 브라우저에 아직 계정으로 옮기지 못한 프롬프트가 {count}개 있어요.</p>
      </div>
      <Button variant="dark" disabled={running} onClick={() => void retry()} className="shrink-0 max-md:w-full">
        다시 옮기기
      </Button>
    </section>
  );
}

/** 목록·상세를 불러오지 못했을 때의 오류 상태. 빈 상태나 '없음'과 구분해서 보여 준다. */
export function LoadError({ onRetry }: { onRetry: () => Promise<void> }) {
  const [running, setRunning] = useState(false);
  async function retry(): Promise<void> {
    setRunning(true);
    try {
      await onRetry();
    } finally {
      setRunning(false);
    }
  }
  return (
    <section role="alert" className="flex flex-col items-start gap-3 rounded-card bg-bg-surface px-6 py-8 sm:px-8">
      <span className="grid size-12 place-items-center rounded-button bg-bg-card text-error-strong shadow-card">
        <CircleAlert aria-hidden="true" size={24} strokeWidth={1.75} />
      </span>
      <h2 className="text-h4 font-bold text-text-primary">목록을 불러오지 못했어요.</h2>
      <p className="max-w-prose text-body-sm text-text-secondary">잠시 뒤에 다시 시도해 주세요.</p>
      <Button variant="primary" disabled={running} onClick={() => void retry()} className="mt-1">
        다시 시도
      </Button>
    </section>
  );
}
