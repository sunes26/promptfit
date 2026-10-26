import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> {
  selected: boolean;
}

export function Chip({ selected, className, type = "button", ...rest }: ChipProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-body-sm font-medium transition-colors",
        selected
          ? "border-bg-inverse bg-bg-inverse text-text-inverse"
          : "border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface",
        className,
      )}
    />
  );
}
