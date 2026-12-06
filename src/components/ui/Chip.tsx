import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> {
  selected: boolean;
}

/** 알약 모양 필터 칩. 선택=잉크 바탕+흰 글자, 기본=흰 바탕+테두리+회색 글자(키트 29:5). */
export function Chip({ selected, className, type = "button", ...rest }: ChipProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-full border px-[18px] text-caption font-medium leading-none transition-colors",
        selected
          ? "border-bg-inverse bg-bg-inverse text-text-inverse"
          : "border-border-strong bg-bg-card text-text-secondary hover:border-text-tertiary hover:text-text-primary",
        className,
      )}
    />
  );
}
