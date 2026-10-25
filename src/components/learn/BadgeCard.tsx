import { Award } from "lucide-react";

export interface BadgeCardProps {
  title: string;
  /** "2026.11.30" 같은 수료 날짜 */
  earnedOn: string;
}

export function BadgeCard({ title, earnedOn }: BadgeCardProps) {
  return (
    <div
      role="img"
      aria-label={`${title} 배지, ${earnedOn} 수료`}
      className="flex size-36 flex-col items-center justify-center gap-2 rounded-card bg-highlight-weak"
    >
      <Award aria-hidden="true" strokeWidth={1.75} className="size-10 text-accent" />
      <span aria-hidden="true" className="text-body-sm font-semibold text-text-primary">
        {title}
      </span>
      <span aria-hidden="true" className="text-caption text-text-secondary">
        {earnedOn}
      </span>
    </div>
  );
}
