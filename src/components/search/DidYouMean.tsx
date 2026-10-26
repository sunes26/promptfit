import Link from "next/link";
import { objectParticle } from "@/lib/search/josa";
import { searchHref } from "@/lib/search/popular";

export interface DidYouMeanProps {
  query: string;
  suggestions: readonly string[];
}

const TERM_CLASS =
  "inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4 hover:text-accent-strong";

/** "혹시 '회의록'을 찾으셨나요?" — 오타로 보이는 검색어 바로 아래 한 줄. 누르면 그 말로 다시 찾는다. */
export function DidYouMean({ query, suggestions }: DidYouMeanProps) {
  if (suggestions.length === 0) return null;
  const [first, ...rest] = suggestions;
  return (
    <p className="mt-2 text-h4 font-semibold text-text-primary">
      혹시 &apos;<s className="mr-1.5 font-normal text-text-tertiary">{query}</s>
      <Link href={searchHref(first)} replace scroll={false} className={TERM_CLASS}>
        {first}
      </Link>
      &apos;{objectParticle(first)} 찾으셨나요?
      {rest.length > 0 ? (
        <span className="ml-3 inline-flex flex-wrap items-center gap-x-2 text-body-sm font-normal text-text-secondary">
          다른 말:
          {rest.map((t) => (
            <Link key={t} href={searchHref(t)} replace scroll={false} className={TERM_CLASS}>
              {t}
            </Link>
          ))}
        </span>
      ) : null}
    </p>
  );
}
