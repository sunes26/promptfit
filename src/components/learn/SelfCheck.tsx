"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/Checkbox";

export interface SelfCheckProps {
  /** 점검표 항목 3~5개 */
  items: readonly string[];
  title?: string;
}

/** 스스로 점검표. 체크는 화면 안에서만 쓰고 저장하지 않는다. */
export function SelfCheck({ items, title = "내 프롬프트 스스로 점검" }: SelfCheckProps) {
  const [checked, setChecked] = useState<ReadonlySet<number>>(new Set());
  function toggle(i: number) {
    const next = new Set(checked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setChecked(next);
  }
  return (
    <fieldset className="my-6 rounded-card border border-border-default px-5 py-4">
      <legend className="px-1 text-label font-bold text-accent-strong">{title}</legend>
      {items.map((item, i) => (
        <Checkbox key={item} label={item} checked={checked.has(i)} onChange={() => toggle(i)} />
      ))}
      <p aria-live="polite" className="mt-1 text-caption text-text-secondary">
        {`${items.length}개 중 ${checked.size}개 · 저장되지 않아요`}
      </p>
    </fieldset>
  );
}
