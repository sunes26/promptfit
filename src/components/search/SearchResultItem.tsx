import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ToolTag, type Tool } from "@/components/ui/Tag";
import { TYPE_LABEL, type SearchHit } from "@/lib/search/options";
import { Marked } from "./Marked";

const TOOL_KEYS: readonly string[] = ["chatgpt", "claude", "gemini", "etc"];

function isTool(value: string): value is Tool {
  return TOOL_KEYS.includes(value);
}

export interface SearchResultItemProps {
  hit: SearchHit;
  query: string;
}

/** 결과 한 줄. data-result는 화살표 키 이동이 찾는 표시다. */
export function SearchResultItem({ hit, query }: SearchResultItemProps) {
  return (
    <li>
      <Link
        href={hit.url}
        data-result=""
        className="block px-5 py-4 hover:bg-bg-surface focus-visible:bg-bg-surface"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="block text-body font-semibold text-text-primary">
            <Marked text={hit.title} query={query} />
          </span>
          <Badge variant="neutral" className="shrink-0">
            {TYPE_LABEL[hit.type]}
          </Badge>
        </span>
        <span className="mt-1 block text-body-sm text-text-secondary">
          <Marked text={hit.snippet} query={query} />
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-2">
          {hit.tools.filter(isTool).map((t) => (
            <ToolTag key={t} tool={t} />
          ))}
          {hit.verified ? <span className="text-label text-text-tertiary">마지막 확인 {hit.verified}</span> : null}
        </span>
      </Link>
    </li>
  );
}
