import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { ToolTag, type Tool } from "@/components/ui/Tag";
import {
  GUIDE_GROUPS,
  GUIDE_GROUP_LABEL,
  guideGroupPath,
  guidePath,
  type GuideGroupId,
} from "@/lib/content/guide-groups";
import { shortDate } from "./format";

export interface GuideRow {
  group: GuideGroupId;
  tools: readonly Tool[];
  slug: string;
  title: string;
  level: string;
  lastVerified: string;
}

interface Props {
  rows: readonly GuideRow[];
  totalCount: number;
  /** 가이드가 있는 묶음. 이 묶음만 탭(/guides/<묶음>)으로 보여 준다. */
  groups: readonly GuideGroupId[];
}

export function GuideSection({ rows, totalCount, groups }: Props) {
  const tabs = [
    { href: "/guides", label: "전체" },
    ...GUIDE_GROUPS.filter((g) => groups.includes(g)).map((g) => ({ href: guideGroupPath(g), label: GUIDE_GROUP_LABEL[g] })),
  ];
  return (
    <section aria-labelledby="guide-title" className="bg-bg-surface py-12 md:py-16">
      <Container>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="guide-title" className="text-h2 font-bold">
            도구별 가이드
          </h2>
          <Link href="/guides" className="link inline-flex min-h-11 items-center text-caption">
            가이드 {totalCount}편 전체 보기
          </Link>
        </div>
        <nav aria-label="도구별 가이드 목록" className="mt-3">
          <ul className="flex flex-wrap gap-x-5">
            {tabs.map((t, i) => (
              <li key={t.href}>
                <Link
                  href={t.href}
                  className={
                    i === 0
                      ? "inline-flex min-h-11 items-center border-b-2 border-text-primary text-caption font-semibold"
                      : "inline-flex min-h-11 items-center text-caption text-text-secondary hover:text-accent"
                  }
                >
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="mt-3 overflow-hidden rounded-card border border-border-default bg-bg-card">
          {rows.map((g) => (
            <li key={`${g.group}/${g.slug}`} className="border-t border-border-default first:border-t-0">
              <Link
                href={guidePath(g)}
                className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-bg-surface"
              >
                <span className="min-w-0 flex-1 basis-60 text-body-sm font-medium">{g.title}</span>
                {g.tools.map((tool) => (
                  <ToolTag key={tool} tool={tool} />
                ))}
                <span className="text-caption text-text-secondary">{g.level}</span>
                <span className="text-caption text-text-tertiary">
                  확인 <time dateTime={g.lastVerified}>{shortDate(g.lastVerified)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
