"use client";

import { useState, type ReactNode } from "react";
import { Chip } from "@/components/ui/Chip";

export interface PromptFilterItem {
  id: string;
  category: string;
  /** 서버에서 렌더한 카드 */
  node: ReactNode;
}

export interface PromptFilterProps {
  items: readonly PromptFilterItem[];
  /** 분류 칩과 카드 격자 사이에 들어갈 내용(도움말 등) */
  between?: ReactNode;
}

const ALL = "__all__";

/** 분류 칩(전체 N · 분류 N)으로 카드 격자를 거른다. 카드는 서버에서 렌더해 넘겨받는다. */
export function PromptFilter({ items, between }: PromptFilterProps) {
  const [active, setActive] = useState<string>(ALL);
  const counts = items.reduce<ReadonlyMap<string, number>>(
    (acc, item) => new Map(acc).set(item.category, (acc.get(item.category) ?? 0) + 1),
    new Map(),
  );
  const chips = [{ id: ALL, label: "전체", count: items.length }, ...[...counts].map(([id, count]) => ({ id, label: id, count }))];
  const visible = active === ALL ? items : items.filter((item) => item.category === active);

  return (
    <div>
      {counts.size > 1 ? (
        <div role="group" aria-label="분류로 거르기" className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <Chip key={chip.id} selected={active === chip.id} onClick={() => setActive(chip.id)}>
              {chip.label}
              <span className="ml-1.5 tabular-nums opacity-80">{chip.count}</span>
            </Chip>
          ))}
        </div>
      ) : null}
      {between}
      <h2 className="sr-only">템플릿 목록</h2>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {visible.map((item) => (
          <li key={item.id}>{item.node}</li>
        ))}
      </ul>
    </div>
  );
}
