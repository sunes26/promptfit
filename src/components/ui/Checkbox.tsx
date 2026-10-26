"use client";

import type { ComponentPropsWithRef, ReactNode } from "react";
import { Check } from "lucide-react";
import clsx from "clsx";

export interface CheckboxProps extends Omit<ComponentPropsWithRef<"input">, "type" | "children"> {
  label: ReactNode;
  className?: string;
}

/** 24px 체크박스. 라벨 전체가 클릭 영역(최소 높이 44). 제어/비제어 모두 지원(네이티브 input 그대로). */
export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label
      className={clsx(
        "inline-flex min-h-11 cursor-pointer items-center gap-3 text-body-sm text-text-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:text-text-tertiary",
        className,
      )}
    >
      <span className="relative inline-flex size-6 shrink-0">
        <input
          {...rest}
          type="checkbox"
          className="peer absolute inset-0 m-0 size-6 cursor-[inherit] appearance-none rounded-control border border-border-strong bg-bg-card checked:border-accent checked:bg-accent"
        />
        <Check
          size={18}
          strokeWidth={2}
          aria-hidden="true"
          className="pointer-events-none absolute left-[3px] top-[3px] text-text-inverse opacity-0 peer-checked:opacity-100"
        />
      </span>
      <span>{label}</span>
    </label>
  );
}
