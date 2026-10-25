"use client";

import { createContext, useContext, type ReactNode } from "react";
import { isEnabled } from "@/lib/flags";
import { cn } from "./cn";

export type AdSize = "leaderboard" | "inArticle" | "sidebar";

const SIZE: Record<AdSize, string> = {
  leaderboard: "min-h-[90px] max-w-[728px]",
  inArticle: "min-h-[180px] max-w-[720px]",
  sidebar: "min-h-[250px] max-w-[300px]",
};

const NoAdsContext = createContext(false);

/** 프롬프트 블록·퀴즈처럼 광고가 들어가면 안 되는 영역을 감싼다. */
export function NoAdsZone({ children }: { children: ReactNode }) {
  return <NoAdsContext.Provider value={true}>{children}</NoAdsContext.Provider>;
}

export interface AdSlotProps {
  size: AdSize;
  className?: string;
}

export function AdSlot({ size, className }: AdSlotProps) {
  const blocked = useContext(NoAdsContext);
  // ADS 스위치가 꺼져 있으면 빈 광고 상자를 남기지 않는다.
  if (blocked || !isEnabled("ADS")) return null;

  return (
    <aside
      aria-label="광고"
      data-ad-size={size}
      className={cn(
        "relative my-6 flex w-full items-center justify-center rounded-card border border-border-default bg-bg-card text-caption text-text-secondary",
        SIZE[size],
        className,
      )}
    >
      <span className="absolute right-2 top-2 rounded-control bg-bg-surface px-1.5 text-label text-text-secondary">
        광고
      </span>
      <span aria-hidden="true">광고</span>
    </aside>
  );
}
