import { cn } from "./cn";

export interface ProgressBarProps {
  value: number;
  max?: number;
  /** 스크린리더용 이름 */
  label: string;
  className?: string;
}

export function ProgressBar({ value, max = 100, label, className }: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      className={cn("h-1.5 w-full overflow-hidden rounded-[3px] bg-bg-surface-2", className)}
    >
      <div className="h-full rounded-[3px] bg-accent" style={{ width: `${percent}%` }} />
    </div>
  );
}
