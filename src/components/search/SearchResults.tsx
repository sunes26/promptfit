import { SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { ToolTag, type Tool } from "@/components/ui/Tag";
import { splitHighlight } from "@/lib/search/highlight";
import { TYPE_LABEL, type SearchDocType, type SearchHit } from "@/lib/search/options";

const ORDER: readonly SearchDocType[] = ["lesson", "guide", "prompt"];
const TOOL_KEYS: readonly string[] = ["chatgpt", "claude", "gemini", "etc"];

function isTool(value: string): value is Tool {
  return TOOL_KEYS.includes(value);
}

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {splitHighlight(text, query).map((p, i) =>
        p.match ? (
          <mark key={i} className="hl">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export interface SearchResultsProps {
  query: string;
  hits: readonly SearchHit[];
}

export function SearchResults({ query, hits }: SearchResultsProps) {
  if (hits.length === 0) return <NoResults query={query} />;
  return (
    <div className="mt-8 space-y-10" aria-live="polite">
      <p className="text-body-sm text-text-secondary">
        「{query}」 검색 결과 {hits.length}개
      </p>
      {ORDER.map((type) => {
        const items = hits.filter((h) => h.type === type);
        if (items.length === 0) return null;
        return (
          <section key={type} aria-labelledby={`result-${type}`}>
            <h2 id={`result-${type}`} className="text-h4 font-semibold text-text-primary">
              {TYPE_LABEL[type]}
              <span className="ml-2 text-body-sm font-normal text-text-secondary">{items.length}개</span>
            </h2>
            <ul className="mt-3 divide-y divide-border-default rounded-card border border-border-default">
              {items.map((h) => (
                <li key={h.id}>
                  <Link href={h.url} className="block px-5 py-4 hover:bg-bg-surface">
                    <span className="block text-body font-semibold text-text-primary">
                      <Marked text={h.title} query={query} />
                    </span>
                    <span className="mt-1 block text-body-sm text-text-secondary">
                      <Marked text={h.description} query={query} />
                    </span>
                    <span className="mt-2 flex flex-wrap gap-2">
                      {h.tools.filter(isTool).map((t) => (
                        <ToolTag key={t} tool={t} />
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

const SUGGESTIONS = [
  { href: "/courses/beginner", label: "초급 코스 보기" },
  { href: "/guides", label: "AI 도구 가이드 보기" },
  { href: "/prompts", label: "프롬프트 템플릿 보기" },
] as const;

function NoResults({ query }: { query: string }) {
  return (
    <div className="mt-8">
      <EmptyState
        icon={SearchX}
        title={`「${query}」에 맞는 결과가 없어요`}
        text="띄어쓰기를 바꾸거나 더 짧은 낱말로 다시 찾아 보세요. 아래에서 바로 둘러볼 수도 있어요."
        action={
          <ul className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="inline-flex min-h-11 items-center rounded-control border border-border-strong bg-bg-card px-4 text-body-sm font-medium text-text-primary hover:bg-bg-surface"
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        }
      />
    </div>
  );
}
