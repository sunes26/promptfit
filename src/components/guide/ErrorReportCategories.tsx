"use client";

import { useId } from "react";
import { AlertCircle } from "lucide-react";
import clsx from "clsx";
import { ERROR_REPORT_CATEGORIES, type ErrorReportCategory } from "@/lib/error-report-shared";

export interface CategoryRadiosProps {
  value: ErrorReportCategory | "";
  error: string;
  onChange: (next: ErrorReportCategory) => void;
}

/** 무엇이 달라졌는지 고르는 카드형 라디오. 화살표 키 이동은 브라우저 라디오 그룹 기본 동작을 쓴다. */
export function CategoryRadios({ value, error, onChange }: CategoryRadiosProps) {
  const groupId = useId();
  const errorId = `${groupId}-error`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-label font-semibold text-text-primary">
        무엇이 달라졌나요? <span className="font-normal text-text-secondary">(하나 고르기)</span>
      </legend>
      <div className="mt-2 flex flex-col gap-2">
        {ERROR_REPORT_CATEGORIES.map((item) => {
          const checked = value === item.value;
          return (
            <label
              key={item.value}
              className={clsx(
                "flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-0.5 rounded-control border px-4 py-2.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
                checked ? "border-accent bg-accent-weak" : "border-border-default bg-bg-card hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name={`${groupId}-category`}
                value={item.value}
                checked={checked}
                onChange={() => onChange(item.value)}
                className="size-5 shrink-0 accent-accent focus-visible:outline-none"
              />
              <span className="text-body-sm font-semibold text-text-primary">{item.label}</span>
              <span className="text-caption text-text-secondary">{item.hint}</span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 flex items-start gap-1.5 text-caption text-pen-red">
          <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" className="mt-[3px] shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </fieldset>
  );
}
