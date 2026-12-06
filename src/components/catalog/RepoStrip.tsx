import type { CatalogRepo } from "@/lib/catalog";
import { formatStars } from "@/lib/catalog/view";
import { OriginBadge } from "./OriginBadge";

/** "많이 쓰는 ○○ 모음": GitHub 저장소 4개를 카드로 보여 준다(새 창으로 열림). 겉모양은 ui/Card raised(링크)와 같다 */
export function RepoStrip({ title, repos }: { title: string; repos: readonly CatalogRepo[] }) {
  return (
    <section aria-labelledby="repo-strip-title" className="mt-8">
      <h2 id="repo-strip-title" className="text-h4 font-bold text-text-primary">
        {title}
      </h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {repos.map((repo) => (
          <li key={repo.name}>
            <a
              href={repo.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full flex-col rounded-card border border-border-default bg-bg-card p-5 shadow-card transition-colors hover:border-accent-border"
            >
              <span className="flex items-center gap-2 text-label text-text-secondary">
                <OriginBadge origin={repo.origin} />
                {repo.stars !== null ? <span>★ {formatStars(repo.stars)}</span> : null}
              </span>
              <span className="mt-3 break-all text-body font-bold text-text-primary">
                {repo.name}
                <span className="sr-only"> (GitHub, 새 창)</span>
              </span>
              <span className="mt-1 text-caption text-text-secondary">{repo.description}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
