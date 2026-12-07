import Link from "next/link";
import type { CatalogCardData } from "@/lib/catalog/view";

export interface CatalogIndexListProps {
  items: readonly Pick<CatalogCardData, "slug" | "name" | "subtitle" | "category">[];
  /** 분야 순서(카탈로그 순서) */
  categories: readonly string[];
  /** 항목별 페이지가 있는 목록 주소. 예: /skills */
  basePath: string;
  /** 요약 줄에 쓰는 이름. 예: 스킬 */
  kindLabel: string;
}

type Item = CatalogIndexListProps["items"][number];

/** 분야 순서대로 묶는다. 목록에 없는 분야는 처음 나온 순서대로 뒤에 붙고, 빈 분야는 뺀다. */
function groupByCategory(items: readonly Item[], categories: readonly string[]): [string, Item[]][] {
  const order = [...categories, ...items.map((i) => i.category)];
  const unique = order.filter((c, i) => order.indexOf(c) === i);
  return unique
    .map((c): [string, Item[]] => [c, items.filter((i) => i.category === c)])
    .filter(([, list]) => list.length > 0);
}

/**
 * 모든 항목의 페이지로 가는 링크 목록. 접혀 있어도 링크가 HTML에 들어 있어
 * 검색 로봇과 스크립트를 끈 사람도 각 페이지를 찾아갈 수 있다.
 */
export function CatalogIndexList({ items, categories, basePath, kindLabel }: CatalogIndexListProps) {
  return (
    <details className="mt-12 rounded-card border border-border-default bg-bg-card px-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-body-sm font-bold text-text-primary">
        전체 {kindLabel} 목록 보기 ({items.length}개)
      </summary>
      <div className="grid gap-6 pb-5 pt-2 sm:grid-cols-2 lg:grid-cols-3">
        {groupByCategory(items, categories).map(([category, list]) => (
          <div key={category} role="group" aria-label={category} className="min-w-0">
            <p className="text-body-sm font-bold text-text-primary">{category}</p>
            <ul className="mt-2 space-y-1">
              {list.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`${basePath}/${item.slug}`}
                    prefetch={false}
                    className="flex min-h-11 min-w-0 flex-wrap items-baseline gap-x-2 py-1 text-body-sm text-text-primary hover:text-accent-strong hover:underline"
                  >
                    <span className="font-medium">{item.name}</span>
                    {item.subtitle ? <span className="truncate text-label text-text-secondary">{item.subtitle}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}
