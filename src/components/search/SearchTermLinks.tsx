import Link from "next/link";
import { searchHref } from "@/lib/search/popular";

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-control border border-border-strong bg-bg-card px-4 text-body-sm font-medium text-text-primary hover:bg-bg-surface";

export interface SearchTermLinksProps {
  terms: readonly string[];
}

/** 누르면 그 낱말로 검색을 다시 하는 링크 모음. */
export function SearchTermLinks({ terms }: SearchTermLinksProps) {
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {terms.map((t) => (
        <li key={t}>
          <Link href={searchHref(t)} prefetch={false} replace scroll={false} className={LINK_CLASS}>
            {t}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export const BROWSE_LINK_CLASS = LINK_CLASS;
