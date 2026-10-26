import type { ReactNode } from "react";
import { cn } from "./cn";

export type BadgeVariant = "neutral" | "accent" | "success" | "danger";

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const VARIANT: Record<BadgeVariant, string> = {
  neutral: "bg-bg-surface text-text-secondary",
  accent: "bg-accent-weak text-accent",
  success: "bg-bg-surface text-success",
  danger: "bg-pen-red-weak text-pen-red",
};

export function Badge({ variant = "neutral", children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-control px-2 py-0.5 text-label font-medium",
        VARIANT[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
