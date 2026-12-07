import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { LevelTag, ToolTag, type Level, type Tool } from "@/components/ui/Tag";

const LEVEL_KEY: Record<string, Level> = {
  초급: "beginner",
  중급: "intermediate",
  고급: "advanced",
  전문가: "expert",
};

export function toLevel(label: string): Level {
  return LEVEL_KEY[label] ?? "beginner";
}

/** 2026-10-20 → 2026.10.20 */
export function formatDate(iso: string): string {
  return iso.replaceAll("-", ".");
}

export interface GuideMetaProps {
  /** 글이 다루는 도구. AI 기초 글은 여러 개일 수 있다. */
  tools: readonly Tool[];
  level: string;
  lastVerified: string;
  /** 걸리는 시간(예: "약 10분"). 없으면 그리지 않는다. */
  time?: string;
  /** 북마크에 쓸 콘텐츠 정보. 없으면 저장 버튼을 그리지 않는다. */
  bookmark?: { id: string; href: string; title: string };
}

/** 시안 33:226: "5분 · 날짜" 한 줄 + 도구·수준 태그. */
export function GuideMeta({ tools, level, lastVerified, time, bookmark }: GuideMetaProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-caption text-text-secondary">
      <span>
        {time ? `${time} · ` : null}
        마지막 확인{" "}
        <time dateTime={lastVerified} className="tabular-nums">
          {formatDate(lastVerified)}
        </time>
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        {tools.map((tool) => (
          <ToolTag key={tool} tool={tool} />
        ))}
        <LevelTag level={toLevel(level)} />
      </span>
      {bookmark ? (
        <BookmarkButton type="guide" id={bookmark.id} href={bookmark.href} title={bookmark.title} size="sm" className="sm:ml-auto" />
      ) : null}
    </div>
  );
}
