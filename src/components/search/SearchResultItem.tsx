import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ToolTag, type Tool } from "@/components/ui/Tag";
import { IMAGES, type SiteImage } from "@/lib/images";
import { TYPE_LABEL, type SearchDocType, type SearchHit } from "@/lib/search/options";
import { Marked } from "./Marked";

const TOOL_KEYS: readonly string[] = ["chatgpt", "claude", "gemini", "etc"];

/** 검색 인덱스에는 분류가 없어서 유형별 그림을 쓴다. */
const TYPE_IMAGE: Readonly<Record<SearchDocType, SiteImage>> = {
  lesson: IMAGES.mascotReader,
  guide: IMAGES.mascotTelescope,
  prompt: IMAGES.chatBubbles,
  skill: IMAGES.mascotPencil,
  mcp: IMAGES.mascotRobot,
};

function isTool(value: string): value is Tool {
  return TOOL_KEYS.includes(value);
}

export interface SearchResultItemProps {
  hit: SearchHit;
  query: string;
}

/** 결과 한 줄(4안 33:512): 작은 그림·제목·요약·도구, 오른쪽 화살표. data-result는 화살표 키 이동이 찾는 표시다. */
export function SearchResultItem({ hit, query }: SearchResultItemProps) {
  const image = TYPE_IMAGE[hit.type];
  const tools = hit.tools.filter(isTool);
  return (
    <li>
      <Link
        href={hit.url}
        data-result=""
        className="flex items-center gap-4 rounded-[16px] border border-border-default bg-bg-card px-4 py-4 hover:border-border-strong focus-visible:border-accent md:gap-[18px] md:px-6 md:py-[22px]"
      >
        <Image
          src={image.src}
          width={image.width}
          height={image.height}
          alt=""
          sizes="88px"
          className="h-14 w-16 shrink-0 rounded-control bg-bg-surface object-contain p-1 md:h-16 md:w-[88px]"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-h4 font-bold text-text-primary">
            <Marked text={hit.title} query={query} />
          </span>
          <span className="mt-1 line-clamp-2 text-body-sm text-text-secondary">
            <Marked text={hit.snippet} query={query} />
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-label font-bold text-teal-strong">{TYPE_LABEL[hit.type]}</span>
            {tools.map((t) => (
              <ToolTag key={t} tool={t} />
            ))}
            {hit.verified ? <span className="text-label text-text-tertiary">마지막 확인 {hit.verified}</span> : null}
          </span>
        </span>
        <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-disabled" />
      </Link>
    </li>
  );
}
