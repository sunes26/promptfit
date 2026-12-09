"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import type { LessonRef } from "@/lib/progress/types";
import { lessonHref } from "./course-progress";
import { pendingSafetyCards } from "./safety-gate";

export interface SafetyGateBannerProps {
  courseSlug: string;
  /** 코스의 안전 카드(서버가 `safetyGateCards`로 고른다). 비어 있으면 아무것도 그리지 않는다 */
  cards: readonly LessonRef[];
}

/**
 * 소프트 안전 게이트 띠. 안전 카드를 아직 다 보지 않은 사람이 그 뒤 강의를 열었을 때만 강의 머리 위에 뜬다.
 * 강의를 막지 않고 링크만 건다. 닫아도 저장하지 않아 다음에 다시 뜬다(결정 6).
 * 서버 렌더·하이드레이션 전에는 진도를 몰라서 그리지 않는다(이미 끝낸 사람에게 깜빡이지 않게).
 */
export function SafetyGateBanner({ courseSlug, cards }: SafetyGateBannerProps) {
  const hydrated = useHydrated();
  const state = useProgress();
  const [dismissed, setDismissed] = useState(false);
  const pending = useMemo(() => pendingSafetyCards(state, cards), [state, cards]);

  if (!hydrated || dismissed || pending.length === 0) return null;
  const first = pending[0];

  return (
    <aside
      role="note"
      aria-label="안전 카드 안내"
      data-safety-gate
      className="flex flex-col gap-3 rounded-card bg-warning-weak px-5 py-4 text-body-sm leading-[1.6] text-text-primary sm:flex-row sm:items-center shadow-popover sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <ShieldCheck aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-warning-strong" />
        <p className="m-0">
          <span className="font-bold text-warning-strong">먼저 3분 안전 카드 {pending.length}장 보기</span>
          <br />
          비밀번호·인증번호를 AI에 넣지 않는 법부터 알아 두면 안전해요. 지금 이 강의는 그대로 봐도 돼요.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Link
          href={lessonHref(courseSlug, first)}
          className="link inline-flex min-h-11 items-center font-bold"
        >
          안전 카드 보러 가기
        </Link>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="안전 카드 안내 닫기"
          className="inline-flex min-h-11 items-center rounded-button px-3 text-text-secondary hover:bg-bg-surface"
        >
          닫기
        </button>
      </div>
    </aside>
  );
}
