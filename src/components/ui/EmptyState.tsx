import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-border-default bg-bg-surface px-6 py-8">
      <Icon size={28} strokeWidth={1.75} className="text-text-tertiary" aria-hidden="true" />
      <h2 className="text-h4 font-semibold text-text-primary">{title}</h2>
      {text ? <p className="max-w-prose text-body text-text-secondary">{text}</p> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
