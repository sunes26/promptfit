import type { ReactNode } from "react";
import { cn } from "./cn";

/**
 * neutral·accent·success·danger는 기존 이름. new(NEW 파랑)·free(무료 틸)는 4안 키트의 알약 배지.
 * 작은 글자(11px)라 대비 AA를 맞추려고 시안보다 한 단계 진한 글자(accent-strong·teal-strong)를 쓴다.
 */
export type BadgeVariant = "neutral" | "accent" | "success" | "danger" | "new" | "free";

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const VARIANT: Record<BadgeVariant, string> = {
  neutral: "bg-bg-surface text-text-secondary",
  accent: "bg-accent-weak text-accent-strong",
  success: "bg-teal-weak text-teal-strong",
  danger: "bg-error-weak text-error-strong",
  new: "bg-accent-badge text-accent-strong font-black tracking-wide",
  free: "bg-teal-weak text-teal-strong font-black",
};

export function Badge({ variant = "neutral", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-[11px] py-1.5 text-label font-bold leading-none",
        VARIANT[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
