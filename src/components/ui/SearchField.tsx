"use client";

import { Search, X } from "lucide-react";
import { useId, type ChangeEvent, type FormEvent } from "react";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  label?: string;
  placeholder?: string;
  /** 오른쪽 단축키 안내 (빈 문자열이면 숨김) */
  shortcutHint?: string;
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  label = "검색",
  placeholder = "가이드, 프롬프트 검색",
  shortcutHint = "Ctrl K",
}: SearchFieldProps) {
  const inputId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit?.(value);
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="relative">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        strokeWidth={1.75}
        className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-text-secondary"
      />
      <input
        id={inputId}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        className="min-h-12 w-full appearance-none rounded-full border border-transparent bg-bg-search pl-11 pr-24 text-body-sm text-text-primary transition-shadow placeholder:text-text-placeholder hover:border-border-default focus:border-accent focus:bg-bg-card focus:shadow-focus focus:outline-none focus:ring-1 focus:ring-accent [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-1">
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="검색어 지우기"
            className="grid size-11 place-items-center rounded-full text-text-secondary hover:text-text-primary"
          >
            <X aria-hidden="true" strokeWidth={1.75} className="size-[18px]" />
          </button>
        ) : shortcutHint ? (
          <kbd className="mr-2.5 rounded-md border border-border-default bg-bg-card px-2 py-0.5 font-sans text-label text-text-secondary">
            {shortcutHint}
          </kbd>
        ) : null}
      </div>
    </form>
  );
}
