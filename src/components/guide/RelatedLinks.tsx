import Link from "next/link";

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

function Cell({ link, alignEnd = false }: { link: RelatedLink; alignEnd?: boolean }) {
  return (
    <Link
      href={link.href}
      className={`flex min-h-11 flex-col gap-1 rounded-card border border-border-default bg-bg-card px-5 py-4 hover:border-border-strong hover:bg-bg-surface ${alignEnd ? "sm:items-end sm:text-right" : ""}`}
    >
      <span className="text-caption text-text-secondary">{link.hint}</span>
      <span className="text-body-sm font-semibold text-text-primary">{link.label}</span>
    </Link>
  );
}

export function RelatedLinks({ previous, next, related = [] }: RelatedLinksProps) {
  if (!previous && !next && related.length === 0) return null;
  return (
    <nav aria-label="이어서 보기" className="mt-10 space-y-8">
      {previous || next ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>{previous ? <Cell link={previous} /> : null}</div>
          <div>{next ? <Cell link={next} alignEnd /> : null}</div>
        </div>
      ) : null}
      {related.length > 0 ? (
        <section aria-labelledby="related-heading">
          <h2 id="related-heading" className="text-h4 font-semibold text-text-primary">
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
