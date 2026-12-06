import { Badge } from "@/components/ui/Badge";
import { cn } from "@/components/ui/cn";
import { ORIGIN_LABEL, type CatalogOrigin } from "@/lib/catalog/view";

/** 공식(파란 알약) / 커뮤니티(회색 알약) 배지. 4안 키트 Badge를 쓴다 */
export function OriginBadge({ origin, className }: { origin: CatalogOrigin; className?: string }) {
  return (
    <Badge variant={origin === "official" ? "accent" : "neutral"} className={cn("shrink-0", className)}>
      {ORIGIN_LABEL[origin]}
    </Badge>
  );
}
