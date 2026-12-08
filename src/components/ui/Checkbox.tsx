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

/**
 * 24px 체크박스. 누르는 영역은 44x44(input 자체가 44px 투명 칸)이고 라벨 전체도 클릭 영역(최소 높이 44).
 * 제어/비제어 모두 지원(네이티브 input 그대로). 보이는 상자는 input 옆 형제 요소가 peer 상태로 그린다.
 */
export function Checkbox({ label, density = "default", className, ...rest }: CheckboxProps) {
  return (
    <label
      className={clsx(
        "inline-flex min-h-11 cursor-pointer items-center text-body-sm text-text-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:text-text-disabled",
        density === "compact" ? "gap-2" : "gap-3",
        className,
      )}
    >
      <span className="relative -mx-2.5 inline-flex size-11 shrink-0 items-center justify-center">
        <input
          {...rest}
          type="checkbox"
          className="peer absolute inset-0 m-0 size-11 cursor-[inherit] appearance-none opacity-0"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none size-6 rounded-md border-[1.5px] border-border-strong bg-bg-card transition-colors peer-checked:border-accent peer-checked:bg-accent peer-hover:border-text-tertiary peer-checked:peer-hover:border-accent-strong peer-checked:peer-hover:bg-accent-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent peer-disabled:border-border-default peer-disabled:bg-bg-surface"
        />
        <Check
          size={18}
          strokeWidth={2}
          aria-hidden="true"
          className="pointer-events-none absolute text-text-inverse opacity-0 peer-checked:opacity-100"
        />
      </span>
      <span>{label}</span>
    </label>
  );
}
