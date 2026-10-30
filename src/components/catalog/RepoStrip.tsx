import type { CatalogRepo } from "@/lib/catalog";
import { formatStars } from "@/lib/catalog/view";
import { OriginBadge } from "./OriginBadge";

/** "많이 쓰는 ○○ 모음": GitHub 저장소 4개를 카드로 보여 준다(새 창으로 열림). */
export function RepoStrip({ title, repos }: { title: string; repos: readonly CatalogRepo[] }) {
  return (
    <section aria-labelledby="repo-strip-title" className="mt-8">
      <h2 id="repo-strip-title" className="text-body font-bold text-text-primary">
        {title}
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {repos.map((repo) => (
          <li key={repo.name}>
            <a
              href={repo.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full flex-col rounded-card border border-border-default bg-bg-card p-4 hover:border-border-strong"
            >
              <span className="flex items-center gap-2 text-label text-text-secondary">
                <OriginBadge origin={repo.origin} />
                {repo.stars !== null ? <span>★ {formatStars(repo.stars)}</span> : null}
              </span>
              <span className="mt-2 break-all text-body-sm font-bold text-text-primary">
                {repo.name}
                <span className="sr-only"> (GitHub, 새 창)</span>
              </span>
              <span className="mt-1 text-label text-text-secondary">{repo.description}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
