import Link from "next/link";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";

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
  alternate,
  bookmark,
}: LessonHeaderProps) {
  const meta = [`읽는 데 ${minutes}분`, `퀴즈 ${quizCount}문항`, ...(level ? [level] : [])].join(" · ");
  return (
    <header className="flex flex-col items-start gap-3 md:gap-4">
      <p className="text-caption font-bold text-teal-strong">
        {order}강 <span className="font-medium text-text-tertiary">/ 전체 {total}강</span>
      </p>
      <h1 className="text-h2 font-bold text-text-primary md:text-h1">{title}</h1>
      <p className="text-caption text-text-tertiary">
        {meta} · <time dateTime={lastVerified}>마지막 확인 {lastVerified.replaceAll("-", ".")}</time>
      </p>
      <p className="max-w-[640px] text-body-lg text-text-primary">{description}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {bookmark ? <BookmarkButton type="lesson" id={bookmark.id} href={bookmark.href} title={title} /> : null}
        <Link href={alternate.href} className="link inline-flex min-h-11 items-center text-body-sm">
          {alternate.label}
        </Link>
      </div>
    </header>
  );
}
