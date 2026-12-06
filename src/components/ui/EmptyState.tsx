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
    <div className="flex flex-col items-start gap-3 rounded-card bg-bg-surface px-6 py-8 sm:px-8">
      <span className="grid size-12 place-items-center rounded-button bg-bg-card text-accent shadow-card">
        <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h2 className="text-h4 font-bold text-text-primary">{title}</h2>
      {text ? <p className="max-w-prose text-body text-text-secondary">{text}</p> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
