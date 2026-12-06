"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { LevelTag, type Level } from "@/components/ui/Tag";
import { GUIDE_GROUP_LABEL, guidePath, type GuideGroupId } from "@/lib/content/guide-groups";
import { GuideToolTabs } from "./GuideToolTabs";
import { formatDate } from "./GuideMeta";

export interface GuideListItem {
  slug: string;
  title: string;
  level: Level;
  /** YYYY-MM-DD */
  lastVerified: string;
  /** 걸리는 시간(예: "약 10분"). 없으면 그리지 않는다. */
  time?: string;
}

export interface GuideGroup {
  id: GuideGroupId;
  description: string;
  items: readonly GuideListItem[];
}

export interface GuideListProps {
  groups: readonly GuideGroup[];
}

const ALL = "all";

function GuideRow({ group, item }: { group: GuideGroupId; item: GuideListItem }) {
  return (
    <li className="border-b border-border-default last:border-b-0 even:bg-bg-surface/50">
      <Link
        href={guidePath({ group, slug: item.slug })}
        className="group flex min-h-11 items-center gap-3 px-4 py-4 hover:bg-bg-surface md:gap-4 md:px-7 md:py-[22px]"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 md:flex-nowrap md:gap-x-4">
          <span className="basis-full text-body-sm font-bold leading-[1.3] text-text-primary group-hover:text-accent-strong md:min-w-0 md:flex-1 md:basis-auto md:text-body-lg md:leading-[1.2]">
            {item.title}
          </span>
          <LevelTag level={item.level} className="hidden md:inline-flex" />
          {item.time ? (
            <span className="shrink-0 text-label text-text-secondary md:w-16 md:text-right md:text-caption">
              {item.time}
            </span>
          ) : null}
          <span className="shrink-0 text-label text-text-secondary md:w-24 md:text-right md:text-caption">
            <time dateTime={item.lastVerified} className="tabular-nums">
              {formatDate(item.lastVerified)}
            </time>
            <span className="md:sr-only"> 확인</span>
          </span>
        </span>
        <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-disabled" />
      </Link>
    </li>
  );
}

function GroupSection({ group }: { group: GuideGroup }) {
  const headingId = `guide-group-${group.id}`;
  return (
    <section aria-labelledby={headingId}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 id={headingId} className="text-h4 font-bold text-text-primary">
          {GUIDE_GROUP_LABEL[group.id]}
        </h3>
        <p className="text-caption text-text-secondary">{group.description}</p>
      </div>
      {group.items.length === 0 ? (
        <p className="mt-3 text-body-sm text-text-secondary">가이드를 준비하고 있어요.</p>
      ) : (
        <ol className="mt-3 overflow-hidden rounded-card border border-border-default bg-bg-card md:rounded-panel">
          {group.items.map((item) => (
            <GuideRow key={item.slug} group={group.id} item={item} />
          ))}
        </ol>
      )}
    </section>
  );
}

/** 묶음별 가이드 목록(시안 33:52 줄 모양). 도구 칩으로 걸러 본다. */
export function GuideList({ groups }: GuideListProps) {
  const [active, setActive] = useState<string>(ALL);
  const tabs = [
    { id: ALL, label: "전체" },
    ...groups.map((g) => ({ id: g.id, label: GUIDE_GROUP_LABEL[g.id] })),
  ];
  const visible = groups.filter((group) => active === ALL || group.id === active);

  return (
    <div>
      <GuideToolTabs tabs={tabs} activeId={active} onChange={setActive} />
      <div className="mt-6 space-y-8 md:space-y-10">
        {visible.map((group) => (
          <GroupSection key={group.id} group={group} />
        ))}
      </div>
    </div>
  );
}
