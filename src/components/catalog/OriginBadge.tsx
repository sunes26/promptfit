import { cn } from "@/components/ui/cn";
import { ORIGIN_LABEL, type CatalogOrigin } from "@/lib/catalog/view";

/** 공식(파란 배경) / 커뮤니티(회색 배경) 작은 배지 */
export function OriginBadge({ origin, className }: { origin: CatalogOrigin; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[4px] px-1.5 text-label font-semibold",
        origin === "official" ? "bg-accent-weak text-accent" : "bg-bg-surface text-text-secondary",
        className,
      )}
    >
      {ORIGIN_LABEL[origin]}
    </span>
  );
}
