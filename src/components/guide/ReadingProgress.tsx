import clsx from "clsx";

export interface ReadingProgressProps {
  /** 0~100 */
  percent: number;
  className?: string;
}

/** 2px 읽은 정도 선. 표시용이라 저장하지 않는다. */
export function ReadingProgress({ percent, className }: ReadingProgressProps) {
  const value = Math.min(100, Math.max(0, Math.round(percent)));
  return (
    <div
      role="progressbar"
      aria-label="읽은 정도"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={clsx("h-0.5 w-full bg-border-default", className)}
    >
      <div className="h-full bg-accent" style={{ width: `${value}%` }} />
    </div>
  );
}
