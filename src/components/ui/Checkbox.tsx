"use client";

import type { ComponentPropsWithRef, ReactNode } from "react";
import { Check } from "lucide-react";
import clsx from "clsx";

export interface CheckboxProps extends Omit<ComponentPropsWithRef<"input">, "type" | "children"> {
  label: ReactNode;
  /** compact면 상자와 라벨 사이를 8px로 좁힌다(가로로 여러 개 늘어놓을 때) */
  density?: "default" | "compact";
  className?: string;
}

/** 24px 체크박스. 라벨 전체가 클릭 영역(최소 높이 44). 제어/비제어 모두 지원(네이티브 input 그대로). */
export function Checkbox({ label, density = "default", className, ...rest }: CheckboxProps) {
  return (
    <label
      className={clsx(
        "inline-flex min-h-11 cursor-pointer items-center text-body-sm text-text-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:text-text-disabled",
        density === "compact" ? "gap-2" : "gap-3",
        className,
      )}
    >
      <span className="relative inline-flex size-6 shrink-0">
        <input
          {...rest}
          type="checkbox"
          className="peer absolute inset-0 m-0 size-6 cursor-[inherit] appearance-none rounded-md border-[1.5px] border-border-strong bg-bg-card transition-colors checked:border-accent checked:bg-accent hover:border-text-tertiary checked:hover:border-accent-strong checked:hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:border-border-default disabled:bg-bg-surface"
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
