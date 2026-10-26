"use client";

import Link from "next/link";
import { useState } from "react";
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

export function GuideList({ groups }: GuideListProps) {
  const [active, setActive] = useState<string>(ALL);
  const tabs = [{ id: ALL, label: "전체" }, ...groups.map((g) => ({ id: g.id, label: GUIDE_GROUP_LABEL[g.id] }))];
  const visible = groups
    .map((group, index) => ({ group, number: index + 1 }))
    .filter(({ group }) => active === ALL || group.id === active);

  return (
    <div>
      <GuideToolTabs tabs={tabs} activeId={active} onChange={setActive} />
      <div className="mt-6 space-y-8">
        {visible.map(({ group, number }) => (
          <section
            key={group.id}
            aria-labelledby={`guide-group-${group.id}`}
            className="overflow-hidden rounded-card border border-border-default bg-bg-card"
          >
            <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border-default bg-bg-surface px-4 py-3">
              <h2 id={`guide-group-${group.id}`} className="text-body font-semibold text-text-primary">
                <span className="mr-2 text-text-secondary">{number}.</span>
                {GUIDE_GROUP_LABEL[group.id]}
              </h2>
              <p className="text-body-sm text-text-secondary">{group.description}</p>
            </header>
            {group.items.length === 0 ? (
              <p className="px-4 py-4 text-body-sm text-text-secondary">가이드를 준비하고 있어요.</p>
            ) : (
              <ol>
                {group.items.map((item, i) => (
                  <li key={item.slug} className="border-b border-border-default last:border-b-0">
                    <Link
                      href={guidePath({ group: group.id, slug: item.slug })}
                      className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-bg-surface"
                    >
                      <span className="w-9 shrink-0 text-body-sm tabular-nums text-text-secondary">
                        {number}.{i + 1}
                      </span>
                      <span className="min-w-0 flex-1 text-body-sm font-medium text-text-primary">{item.title}</span>
                      <LevelTag level={item.level} />
                      <time
                        dateTime={item.lastVerified}
                        className="w-24 shrink-0 text-right text-caption tabular-nums text-text-secondary"
                      >
                        {formatDate(item.lastVerified)}
                      </time>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
