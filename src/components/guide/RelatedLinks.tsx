import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/components/ui/cn";

export interface RelatedLink {
  href: string;
  label: string;
  hint: string;
}

export interface RelatedLinksProps {
  previous?: RelatedLink;
  next?: RelatedLink;
  /** 이어서 해 볼 만한 템플릿·코스 */
  related?: readonly RelatedLink[];
}

type Direction = "previous" | "next" | "none";

function Cell({ link, direction = "none" }: { link: RelatedLink; direction?: Direction }) {
  const alignEnd = direction === "next";
  return (
    <Link
      href={link.href}
      className={cn(
        "group flex min-h-11 items-center gap-3 rounded-card border border-border-default bg-bg-card px-5 py-4 transition-colors hover:border-accent-border",
        alignEnd && "sm:flex-row-reverse sm:text-right",
      )}
    >
      {direction === "previous" ? (
        <ChevronLeft aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-disabled" />
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-caption text-text-secondary">{link.hint}</span>
        <span className="text-body-sm font-bold text-text-primary group-hover:text-accent-strong">{link.label}</span>
      </span>
      {direction === "next" ? (
        <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-disabled" />
      ) : null}
    </Link>
  );
}

export function RelatedLinks({ previous, next, related = [] }: RelatedLinksProps) {
  if (!previous && !next && related.length === 0) return null;
  return (
    <nav aria-label="이어서 보기" className="mt-10 space-y-8">
      {previous || next ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>{previous ? <Cell link={previous} direction="previous" /> : null}</div>
          <div>{next ? <Cell link={next} direction="next" /> : null}</div>
        </div>
      ) : null}
      {related.length > 0 ? (
        <section aria-labelledby="related-heading">
          <h2 id="related-heading" className="text-h4 font-bold text-text-primary">
            함께 보면 좋아요
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {related.map((link) => (
              <li key={link.href}>
                <Cell link={link} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </nav>
  );
}
