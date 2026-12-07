"use client";

import { startTransition, useEffect, useState } from "react";
import { cn } from "@/components/ui/cn";
import { ageInDays, classifyAge, formatVerifiedDate } from "@/lib/content/facts.age";

export interface FactStampProps {
  verifiedAt: string;
  confidence: "H" | "M";
  /** 유료 계정 화면에서 확인한 사실이면 "paid" */
  observedPlan?: "free" | "paid";
  warnAfterDays: number;
  reportAfterDays: number;
  /** 테스트용: 주면 이 시각(ms)으로 바로 판단한다. 운영에서는 비워 둔다 */
  nowMs?: number;
}

/**
 * 확인일 배지. 서버가 그린 날짜 글자는 그대로 두고, 하이드레이션 뒤에만 현재 시각과 비교해
 * 오래됐으면 경고를 덧붙인다. 프리렌더 중 Date.now()를 읽으면 안 되므로(cacheComponents)
 * Next 문서의 "effect에서 읽기" 방식을 따른다. 처음 렌더(서버·하이드레이션)는 항상 중립 표시다.
 */
export function FactStamp({ verifiedAt, confidence, observedPlan, warnAfterDays, reportAfterDays, nowMs }: FactStampProps) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // 테스트가 시각을 주입하면 그 값, 아니면 지금. 하이드레이션 이후에만 읽는다.
    startTransition(() => setNow(nowMs ?? Date.now()));
  }, [nowMs]);

  const age = now === null ? "fresh" : classifyAge(verifiedAt, now, { warnAfterDays, reportAfterDays });
  const stale = age !== "fresh";
  const days = now === null ? Number.NaN : ageInDays(verifiedAt, now);
  const extras = [confidence === "M" ? "참고용" : null, observedPlan === "paid" ? "유료 계정 화면" : null].filter(
    (s): s is string => s !== null,
  );

  return (
    <span
      data-fact-stamp={stale ? "stale" : "ok"}
      className={cn(
        "ml-1.5 inline-block whitespace-nowrap align-baseline text-label font-medium leading-none",
        stale ? "rounded bg-warning-weak px-1 py-0.5 text-warning-strong" : "text-text-tertiary",
      )}
    >
      <time dateTime={verifiedAt}>{`확인일 ${formatVerifiedDate(verifiedAt)}`}</time>
      {extras.length > 0 ? ` · ${extras.join(" · ")}` : null}
      {stale ? (
        <span>
          {" · "}확인한 지 오래됐어요{Number.isNaN(days) ? "" : `(${days}일)`}
        </span>
      ) : null}
    </span>
  );
}
