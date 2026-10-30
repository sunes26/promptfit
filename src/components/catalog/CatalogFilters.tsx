"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import type { CatalogSort } from "@/lib/catalog/view";

export interface FilterGroup {
  id: string;
  label: string;
  options: readonly { value: string; label: string }[];
}

export interface SortOption {
  value: CatalogSort;
  label: string;
}

export interface CatalogFiltersProps {
  idPrefix: string;
  groups: readonly FilterGroup[];
  selected: Readonly<Record<string, readonly string[]>>;
  onToggle: (group: string, value: string) => void;
  sorts: readonly SortOption[];
  sort: CatalogSort;
  onSort: (sort: CatalogSort) => void;
  onReset: () => void;
}

/** 왼쪽 필터 패널: 체크박스 묶음 + 정렬. 데스크톱 사이드바와 모바일 접이식 패널이 같이 쓴다. */
export function CatalogFilters({ idPrefix, groups, selected, onToggle, sorts, sort, onSort, onReset }: CatalogFiltersProps) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-border-default pb-3">
        <h2 className="text-body-sm font-bold text-text-primary">필터</h2>
        <button type="button" onClick={onReset} className="min-h-11 text-label font-semibold text-accent underline">
          필터 초기화
        </button>
      </div>
      {groups.map((group) => (
        <fieldset key={group.id} className="border-b border-border-default py-4">
          <legend className="float-left mb-1 w-full text-label font-semibold text-text-secondary">{group.label}</legend>
          <div className="clear-both flex flex-col">
            {group.options.map((opt) => (
              <Checkbox
                key={opt.value}
                id={`${idPrefix}-${group.id}-${opt.value}`}
                label={opt.label}
                checked={(selected[group.id] ?? []).includes(opt.value)}
                onChange={() => onToggle(group.id, opt.value)}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset className="py-4">
        <legend className="float-left mb-1 w-full text-label font-semibold text-text-secondary">정렬</legend>
        <div className="clear-both flex flex-col">
          {sorts.map((opt) => (
            <label key={opt.value} className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-body-sm text-text-primary">
              <input
                type="radio"
                name={`${idPrefix}-sort`}
                value={opt.value}
                checked={sort === opt.value}
                onChange={() => onSort(opt.value)}
                className="size-5 accent-[var(--color-accent)]"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
