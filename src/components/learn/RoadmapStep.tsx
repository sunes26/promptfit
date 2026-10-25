import { Check, Lock } from "lucide-react";
import type { ReactNode } from "react";
import clsx from "clsx";

export type RoadmapStepStatus = "done" | "current" | "todo" | "locked";

export interface RoadmapStepProps {
  order: number;
  title: string;
  goal: string;
  meta: string;
  status: RoadmapStepStatus;
  isLast?: boolean;
  /** 현재 강의 등 오른쪽에 둘 행동 버튼 */
  action?: ReactNode;
  /** 잠금 안내 글 (기본 "잠김") */
  lockedLabel?: string;
}

function Rail({ order, status }: { order: number; status: RoadmapStepStatus }) {
  if (status === "done") {
    return (
      <span className="grid size-8 place-items-center rounded-full bg-accent text-text-inverse">
        <Check aria-hidden="true" strokeWidth={2.25} className="size-4" />
      </span>
    );
  }
  if (status === "current") {
    return (
      <span className="grid size-8 place-items-center rounded-full bg-accent text-label font-semibold text-text-inverse ring-4 ring-accent-weak">
        {order}
      </span>
    );
  }
  return (
    <span className="grid size-8 place-items-center rounded-full border border-border-strong bg-bg-page text-label text-text-secondary">
      {order}
    </span>
  );
}

function LockNote({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-body-sm text-text-tertiary">
      <Lock aria-hidden="true" strokeWidth={1.75} className="size-4" />
      {label}
    </span>
  );
}

export function RoadmapStep({
  order,
  title,
  goal,
  meta,
  status,
  isLast = false,
  action,
  lockedLabel = "잠김",
}: RoadmapStepProps) {
  return (
    <li
      aria-current={status === "current" ? "step" : undefined}
      className="relative flex gap-4 pb-8 last:pb-0 md:gap-5"
    >
      <div className="relative flex w-8 shrink-0 justify-center">
        <Rail order={order} status={status} />
        {isLast ? null : (
          <span
            aria-hidden="true"
            className={clsx(
              "absolute -bottom-8 top-9 left-1/2 w-0.5 -translate-x-1/2",
              status === "done" ? "bg-accent" : "bg-border-strong",
            )}
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-6">
        <div className="min-w-0">
          <h3
            className={clsx(
              "text-body font-semibold",
              status === "current" ? "text-accent" : "text-text-primary",
            )}
          >
            {order}강 · {title}
          </h3>
          <p className="text-body-sm text-text-secondary">{goal}</p>
          <p className="text-caption text-text-tertiary">{meta}</p>
        </div>
        <div className="shrink-0">
          {status === "done"
            ? (action ?? (
                <span className="inline-flex items-center gap-1 text-body-sm text-success">
                  <Check aria-hidden="true" strokeWidth={1.75} className="size-4" />
                  완료
                </span>
              ))
            : null}
          {status === "current" ? action : null}
          {status === "todo" ? action ?? <LockNote label={lockedLabel} /> : null}
          {status === "locked" ? <LockNote label={lockedLabel} /> : null}
        </div>
      </div>
    </li>
  );
}
