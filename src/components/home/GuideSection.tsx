import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { ToolTag, type Tool } from "@/components/ui/Tag";
import { shortDate } from "./format";

export interface GuideRow {
  tool: Tool;
  slug: string;
  title: string;
  level: string;
  lastVerified: string;
}

interface Props {
  rows: readonly GuideRow[];
  totalCount: number;
  /** 가이드가 있는 도구. 이 도구만 탭(/guides/<도구>)으로 보여 준다. */
  tools: readonly Tool[];
}

const TOOL_TABS: readonly { tool: Tool; label: string }[] = [
  { tool: "chatgpt", label: "ChatGPT" },
  { tool: "claude", label: "Claude" },
  { tool: "gemini", label: "Gemini" },
  { tool: "etc", label: "기타" },
];

export function GuideSection({ rows, totalCount, tools }: Props) {
  const tabs = [
    { href: "/guides", label: "전체" },
    ...TOOL_TABS.filter((t) => tools.includes(t.tool)).map((t) => ({ href: `/guides/${t.tool}`, label: t.label })),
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
            <li key={`${g.tool}/${g.slug}`} className="border-t border-border-default first:border-t-0">
              <Link
                href={`/guides/${g.tool}/${g.slug}`}
                className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-bg-surface"
              >
                <span className="min-w-0 flex-1 basis-60 text-body-sm font-medium">{g.title}</span>
                <ToolTag tool={g.tool} />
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
