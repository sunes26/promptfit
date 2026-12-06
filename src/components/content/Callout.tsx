import { Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

export type CalloutType = "info" | "warning";

export interface CalloutProps {
  type?: CalloutType;
  children: ReactNode;
}

const STYLE: Record<CalloutType, { box: string; icon: string; label: string }> = {
  info: { box: "border-accent-border bg-accent-weak", icon: "text-accent", label: "알아두기" },
  warning: { box: "border-warning/30 bg-warning/10", icon: "text-error-strong", label: "주의" },
};

export function Callout({ type = "info", children }: CalloutProps) {
  const style = STYLE[type];
  const Icon = type === "info" ? Info : TriangleAlert;
  return (
    <aside className={cn("my-6 flex gap-3 rounded-card border px-5 py-4", style.box)} aria-label={style.label}>
      <Icon size={22} strokeWidth={1.75} className={cn("mt-[3px] shrink-0", style.icon)} aria-hidden="true" />
      <div className="min-w-0 text-body text-text-primary [&>p]:m-0 [&>p+p]:mt-3">{children}</div>
    </aside>
  );
}
