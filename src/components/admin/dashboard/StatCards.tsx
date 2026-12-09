import Link from "next/link";
import { cn } from "@/components/ui/cn";
import type { StatCardModel } from "./dashboard-model";

/** 숫자 카드 한 줄(4칸). href가 있으면 해당 처리함으로 이동. */
export function StatCards({ cards, label }: { cards: readonly StatCardModel[]; label: string }) {
  return (
    <ul aria-label={label} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => {
        const body = (
          <>
            <span className="text-caption text-text-secondary">{c.label}</span>
            <span className={cn("text-h2 font-bold", c.highlight ? "text-warning" : "text-text-primary")}>{c.value}</span>
            <span className="text-caption text-text-tertiary">{c.sub}</span>
          </>
        );
        const cls = cn(
          "flex h-full flex-col gap-2 rounded-card border p-5",
          c.highlight ? "border-warning/40 bg-warning-weak" : "border-border-default bg-bg-card",
        );
        return (
          <li key={c.key}>
            {c.href ? (
              <Link href={c.href} className={cn(cls, "transition-colors hover:border-text-tertiary")}>
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
