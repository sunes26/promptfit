import type { ReactNode } from "react";
import { cn } from "@/components/ui/cn";

export type CalloutType = "info" | "warning";

export interface CalloutProps {
  type?: CalloutType;
  children: ReactNode;
}

/**
 * 시안 33:230(주의)·31:298(핵심): 테두리 없는 옅은 바탕 + 왼쪽 굵은 라벨.
 * 라벨 글자는 작은 글자 AA를 맞추려고 시안 색보다 한 단계 진한 strong 토큰을 쓴다.
 */
const STYLE: Record<CalloutType, { box: string; label: string; text: string }> = {
  info: { box: "bg-accent-weak", label: "text-accent-strong", text: "알아두기" },
  warning: { box: "bg-warning-weak", label: "text-warning-strong", text: "주의" },
};

export function Callout({ type = "info", children }: CalloutProps) {
  const style = STYLE[type];
  return (
    <aside className={cn("my-6 flex flex-col gap-1.5 rounded-card px-6 py-5 md:flex-row md:gap-3.5", style.box)} aria-label={style.text}>
      <span aria-hidden="true" className={cn("shrink-0 text-caption font-black leading-[1.5] md:pt-px", style.label)}>
        {style.text}
      </span>
      <div className="min-w-0 text-body-sm font-medium leading-[1.6] text-text-primary [&>p]:m-0 [&>p+p]:mt-3">
        {children}
      </div>
    </aside>
  );
}
