import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { GUIDE_GROUP_LABEL, guideGroupPath, type GuideGroupId } from "@/lib/content/guide-groups";
import { GUIDE_GROUP_IMAGE, isPhoto } from "./guide-visuals";

export interface GuideToolCardData {
  id: GuideGroupId;
  count: number;
}

export interface GuideToolCardsProps {
  groups: readonly GuideToolCardData[];
}

/** 열 수를 묶음 수에 맞춰 마지막 줄에 카드 하나만 남지 않게 한다. */
const COLUMNS: Record<number, string> = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-2 xl:grid-cols-4",
};

function ToolCard({ id, count, first }: GuideToolCardData & { first: boolean }) {
  const image = GUIDE_GROUP_IMAGE[id];
  const label = GUIDE_GROUP_LABEL[id];
  return (
    <li>
      <Link
        href={guideGroupPath(id)}
        className="group flex h-full items-stretch overflow-hidden rounded-panel border border-border-default bg-bg-card shadow-card transition-colors hover:border-accent-border md:flex-col md:rounded-[20px]"
      >
        <div
          className={cn(
            "relative w-[120px] shrink-0 md:h-[190px] md:w-full",
            !isPhoto(id) && "bg-bg-surface",
          )}
        >
          <Image
            src={image.src}
            alt=""
            fill
            loading="eager"
            fetchPriority={first ? "high" : undefined}
            sizes="(min-width: 768px) 416px, 120px"
            className={isPhoto(id) ? "object-cover" : "object-contain p-3"}
          />
        </div>
        <div className="flex min-h-[110px] flex-col justify-center gap-1.5 px-4 py-4 md:gap-2 md:px-6 md:py-[22px]">
          <h3 className="text-[1.1875rem] font-bold leading-[1.2] tracking-[-0.02em] text-text-primary md:text-[1.5rem]">
            {label}
          </h3>
          <p className="text-label text-text-secondary md:text-caption">가이드 {count}개</p>
          <span className="inline-flex items-center gap-0.5 text-caption font-bold text-accent-strong group-hover:underline md:text-body-sm">
            가이드 보기
            <ChevronRight aria-hidden="true" strokeWidth={2} className="size-4" />
          </span>
        </div>
      </Link>
    </li>
  );
}

/** 가이드 허브의 도구 카드(시안 33:33, 모바일 36:18). */
export function GuideToolCards({ groups }: GuideToolCardsProps) {
  if (groups.length === 0) return null;
  return (
    <ul className={cn("grid gap-3.5 md:gap-6", COLUMNS[groups.length] ?? "md:grid-cols-3")}>
      {/* 카드가 모두 첫 화면에 들어오므로 그림을 바로 받고, 첫 카드(LCP)만 우선순위를 높인다. */}
      {groups.map((group, index) => (
        <ToolCard key={group.id} {...group} first={index === 0} />
      ))}
    </ul>
  );
}
