import { cn } from "./cn";

/** default=회색 줄 위 파랑, inverse=파란 배너 위 흰 줄(25%) 위 흰색 */
export type ProgressBarTone = "default" | "inverse";

export interface ProgressBarProps {
  value: number;
  max?: number;
  /** 스크린리더용 이름 */
  label: string;
  tone?: ProgressBarTone;
  className?: string;
}

const TONE: Record<ProgressBarTone, { track: string; fill: string }> = {
  default: { track: "bg-bg-surface-2", fill: "bg-accent" },
  inverse: { track: "bg-text-inverse/25", fill: "bg-text-inverse" },
};

export function ProgressBar({ value, max = 100, label, tone = "default", className }: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;
  const colors = TONE[tone];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      className={cn("h-2 w-full overflow-hidden rounded-full", colors.track, className)}
    >
      <div className={cn("h-full rounded-full", colors.fill)} style={{ width: `${percent}%` }} />
    </div>
  );
}
