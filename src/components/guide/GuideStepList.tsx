import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LevelTag, type Level } from "@/components/ui/Tag";
import { guidePath, type GuideGroupId } from "@/lib/content/guide-groups";
import { formatDate } from "./GuideMeta";
import { padOrder } from "./guide-visuals";

export interface GuideStepItem {
  slug: string;
  title: string;
  description: string;
  level: Level;
  /** YYYY-MM-DD */
  lastVerified: string;
  /** 걸리는 시간(예: "약 10분") */
  time?: string;
}

export interface GuideStepListProps {
  group: GuideGroupId;
  items: readonly GuideStepItem[];
}

function StepRow({ group, item, index }: { group: GuideGroupId; item: GuideStepItem; index: number }) {
  return (
    <li>
      <Link
        href={guidePath({ group, slug: item.slug })}
        className="group flex items-center gap-4 rounded-card border border-border-default bg-bg-card px-4 py-4 transition-colors hover:border-accent-border md:gap-[22px] md:rounded-panel md:px-7 md:py-6"
      >
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-button bg-accent-weak text-body-sm font-black tabular-nums text-accent-strong md:size-12"
        >
          {padOrder(index)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-body font-bold leading-[1.3] text-text-primary group-hover:text-accent-strong md:text-[1.1875rem] md:leading-[1.2]">
            {item.title}
          </span>
          <span className="mt-1.5 line-clamp-2 text-caption text-text-secondary md:line-clamp-1 md:text-body-sm">
            {item.description}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-text-secondary md:hidden">
            {item.time ? <span>{item.time}</span> : null}
            <span>
              <time dateTime={item.lastVerified} className="tabular-nums">
                {formatDate(item.lastVerified)}
              </time>{" "}
              확인
            </span>
          </span>
        </span>
        <span className="hidden shrink-0 flex-col items-end gap-1.5 text-caption text-text-secondary md:flex">
          <LevelTag level={item.level} />
          <span>
            {item.time ? `${item.time} · ` : null}
            <time dateTime={item.lastVerified} className="tabular-nums">
              {formatDate(item.lastVerified)}
            </time>{" "}
            확인
          </span>
        </span>
        <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-disabled" />
      </Link>
    </li>
  );
}

/** 도구별 가이드 페이지의 번호 카드 목록(시안 33:135). 순서대로 따라 하기 좋게 01, 02로 번호를 단다. */
export function GuideStepList({ group, items }: GuideStepListProps) {
  return (
    <ol className="grid gap-3 md:gap-3.5">
      {items.map((item, index) => (
        <StepRow key={item.slug} group={group} item={item} index={index} />
      ))}
    </ol>
  );
}
