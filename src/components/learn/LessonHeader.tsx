import Link from "next/link";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { Badge } from "@/components/ui/Badge";
import { lessonLabel } from "./lesson-label";

/** 규격 v2 강의의 머리 정보(없으면 기존 머리 그대로) */
export interface LessonHeaderV2 {
  readMinutes: number;
  practiceMinutes: number;
  isCard?: boolean;
  safetyCard?: boolean;
  needsPaid?: "none" | "optional" | "required";
  freeAlternative?: string;
}

export interface LessonHeaderProps {
  title: string;
  description: string;
  order: number;
  total: number;
  minutes: number;
  quizCount: number;
  lastVerified: string; // YYYY-MM-DD
  /** 코스 레벨. 예: "초급" */
  level?: string;
  /** 표시 번호("0", "M1"). 없으면 order */
  code?: string;
  track?: "core" | "optional";
  v2?: LessonHeaderV2;
  /** 한 페이지로 보기 / 탭으로 나눠 보기 */
  alternate: { href: string; label: string };
  /** 북마크에 쓸 강의 id와 대표 주소. 없으면 저장 버튼을 그리지 않는다. */
  bookmark?: { id: string; href: string };
}

/** 강의 제목 영역(시안 31:294~31:297). 경로는 위 띠(코스 이름)와 JSON-LD가 대신한다. */
export function LessonHeader({
  title,
  description,
  order,
  total,
  minutes,
  quizCount,
  lastVerified,
  level,
  code,
  track,
  v2,
  alternate,
  bookmark,
}: LessonHeaderProps) {
  const timeText = v2
    ? `읽기 ${v2.readMinutes}분 + 직접 해 보기 ${v2.practiceMinutes}분 (첫 시도 기준)`
    : `읽는 데 ${minutes}분`;
  const meta = [timeText, `퀴즈 ${quizCount}문항`, ...(level ? [level] : [])].join(" · ");
  return (
    <header className="flex flex-col items-start gap-3 md:gap-4">
      <p className="text-caption font-bold text-teal-strong">
        {lessonLabel({ order, code, track })}
        {track === "optional" ? null : (
          <span className="font-medium text-text-tertiary"> / 전체 {total}강</span>
        )}
      </p>
      {v2 && (v2.isCard || v2.safetyCard || (v2.needsPaid && v2.needsPaid !== "none")) ? (
        <div className="flex flex-wrap items-center gap-2">
          {v2.isCard ? <Badge variant="neutral">짧은 카드</Badge> : null}
          {v2.safetyCard ? <Badge variant="danger">안전 카드</Badge> : null}
          {v2.needsPaid === "required" ? <Badge variant="danger">유료 필요</Badge> : null}
          {v2.needsPaid === "optional" ? <Badge variant="accent">유료면 더 좋아요</Badge> : null}
        </div>
      ) : null}
      <h1 className="text-h2 font-bold text-text-primary md:text-h1">{title}</h1>
      <p className="text-caption text-text-tertiary">
        {meta} · <time dateTime={lastVerified}>마지막 확인 {lastVerified.replaceAll("-", ".")}</time>
      </p>
      <p className="max-w-[640px] text-body-lg text-text-primary">{description}</p>
      {v2 && v2.needsPaid && v2.needsPaid !== "none" ? (
        <div role="note" className="max-w-[640px] rounded-card bg-warning-weak px-5 py-4 text-body-sm font-medium leading-[1.6] text-text-primary">
          <p className="m-0 text-body font-bold text-warning-strong">
            {v2.needsPaid === "required" ? "유료 필요" : "유료 기능을 쓰면 더 좋아요"}
            <span className="text-body-sm font-medium"> (무료 대체 있음)</span>
          </p>
          {v2.freeAlternative ? <p className="m-0 mt-1">무료로 하려면: {v2.freeAlternative}</p> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {bookmark ? <BookmarkButton type="lesson" id={bookmark.id} href={bookmark.href} title={title} /> : null}
        <Link href={alternate.href} className="link inline-flex min-h-11 items-center text-body-sm">
          {alternate.label}
        </Link>
      </div>
    </header>
  );
}
