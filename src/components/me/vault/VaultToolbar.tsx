"use client";

import type { ReactNode } from "react";
import { Chip } from "@/components/ui/Chip";
import { SearchField } from "@/components/ui/SearchField";
import { Select } from "@/components/ui/Select";
import { SOURCE_LABEL, SOURCE_TYPES } from "@/lib/vault/types";
import { SORT_OPTIONS, type SortKey, type SourceFilter, type VaultFilter } from "./filter";

export interface VaultToolbarProps {
  filter: VaultFilter;
  counts: Record<SourceFilter, number>;
  onChange: (next: VaultFilter) => void;
  /** 정렬 오른쪽 자리(비회원은 [+ 새 프롬프트]) */
  trailing?: ReactNode;
}

const CHIPS: readonly { value: SourceFilter; label: string }[] = [
  { value: "all", label: "전체" },
  ...SOURCE_TYPES.map((type) => ({ value: type, label: SOURCE_LABEL[type] })),
];

const SORT_VALUES: readonly string[] = SORT_OPTIONS.map((o) => o.value);

/** 검색 · 출처 칩 · 정렬. 개수가 0인 출처 칩은 흐리게 두고 누를 수 없다. */
export function VaultToolbar({ filter, counts, onChange, trailing }: VaultToolbarProps) {
  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
        <div className="md:w-[340px]">
          <SearchField
            value={filter.query}
            onChange={(query) => onChange({ ...filter, query })}
            label="내 프롬프트 검색"
            placeholder="제목·본문에서 찾기"
            shortcutHint=""
          />
        </div>
        <div role="group" aria-label="출처" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
          {CHIPS.map(({ value, label }) => (
            <Chip
              key={value}
              selected={filter.source === value}
              disabled={counts[value] === 0}
              onClick={() => onChange({ ...filter, source: value })}
              className="shrink-0 disabled:cursor-not-allowed disabled:text-text-disabled"
            >
              {`${label} ${counts[value]}`}
            </Chip>
          ))}
        </div>
        <div className="flex items-center gap-3 md:ml-auto">
          <Select
            label="정렬"
            fieldClassName="[&>label]:sr-only"
            className="min-w-36 border-transparent"
            options={SORT_OPTIONS}
            value={filter.sort}
            onValueChange={(sort) => {
              if (SORT_VALUES.includes(sort)) onChange({ ...filter, sort: sort as SortKey });
            }}
          />
          {trailing}
        </div>
      </div>
    </div>
  );
}
