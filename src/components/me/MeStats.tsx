"use client";

import { useHydrated, useProgress } from "@/lib/progress";
import { useVault } from "@/lib/vault/use-vault";
import { meStats } from "./stats";

const EMPTY_VALUE = "–";

interface StatTileProps {
  value: string;
  label: string;
}

function StatTile({ value, label }: StatTileProps) {
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-card border border-border-default bg-bg-card px-3 py-3.5 text-center md:min-w-28 md:flex-none md:px-6 md:py-[18px]">
      <p className="text-[1.375rem] font-black leading-none text-accent md:text-[1.75rem]">{value}</p>
      <p className="text-label text-text-secondary">{label}</p>
    </li>
  );
}

/** 머리글 오른쪽 요약 숫자. 하이드레이션 전에는 빈 값으로 같은 자리를 잡는다. */
export function MeStats() {
  const state = useProgress();
  const hydrated = useHydrated();
  const vault = useVault();
  const stats = meStats(state);
  const show = (n: number | null, suffix = ""): string =>
    hydrated && n !== null ? `${n}${suffix}` : EMPTY_VALUE;

  return (
    <ul aria-label="학습 요약" aria-busy={!hydrated || !vault.ready} className="flex w-full gap-2.5 md:w-auto md:gap-3.5">
      <StatTile value={show(stats.completed)} label="완료한 강의" />
      <StatTile value={show(stats.accuracy, "%")} label="퀴즈 정답률" />
      <StatTile value={vault.ready ? String(vault.items.length) : EMPTY_VALUE} label="내 프롬프트" />
    </ul>
  );
}
