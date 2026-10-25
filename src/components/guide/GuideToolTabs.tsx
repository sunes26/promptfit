"use client";

import { Chip } from "@/components/ui/Chip";

export interface GuideToolTab {
  id: string;
  label: string;
}

export interface GuideToolTabsProps {
  tabs: readonly GuideToolTab[];
  activeId: string;
  onChange: (id: string) => void;
}

export function GuideToolTabs({ tabs, activeId, onChange }: GuideToolTabsProps) {
  return (
    <div role="group" aria-label="도구별로 보기" className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Chip key={tab.id} selected={tab.id === activeId} onClick={() => onChange(tab.id)}>
          {tab.label}
        </Chip>
      ))}
    </div>
  );
}
