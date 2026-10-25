import Link from "next/link";
import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import type { BreadcrumbEntry } from "@/lib/seo/jsonld";

export interface LessonHeaderProps {
  title: string;
  description: string;
  order: number;
  total: number;
  minutes: number;
  quizCount: number;
  lastVerified: string; // YYYY-MM-DD
  crumbs: readonly BreadcrumbEntry[];
  /** 한 페이지로 보기 / 탭으로 나눠 보기 */
  alternate: { href: string; label: string };
  /** 북마크에 쓸 강의 id와 대표 주소. 없으면 저장 버튼을 그리지 않는다. */
  bookmark?: { id: string; href: string };
}

export function LessonHeader({
  title,
  description,
  order,
  total,
  minutes,
  quizCount,
  lastVerified,
  crumbs,
  alternate,
  bookmark,
}: LessonHeaderProps) {
  const last = crumbs.length - 1;
  const items = crumbs.map((c, i) => ({ label: c.name, href: i === last ? undefined : c.path }));
  return (
    <header>
      <Breadcrumb items={items} />
      <h1 className="mt-2 text-h3 font-bold text-text-primary md:text-h1">{title}</h1>
      {/* 모바일에서는 링크를 다음 줄에 고정해 글꼴이 바뀔 때 줄바꿈이 달라지며 화면이 밀리지 않게 한다. */}
      <p className="mt-3 flex flex-col items-start gap-y-1 text-body-sm text-text-secondary sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
        <span>
          {order}강 / {total} · 읽는 데 {minutes}분 · 퀴즈 {quizCount}문항
        </span>
        <span aria-hidden="true" className="hidden h-4 w-px bg-border-strong sm:inline-block" />
        <Link href={alternate.href} className="link inline-flex min-h-11 items-center">
          {alternate.label}
        </Link>
      </p>
      {bookmark ? (
        <div className="mt-3">
          <BookmarkButton type="lesson" id={bookmark.id} href={bookmark.href} title={title} />
        </div>
      ) : null}
      <p className="mt-2 max-w-prose text-body text-text-primary">{description}</p>
      <p className="mt-2 text-caption text-text-tertiary">
        <time dateTime={lastVerified}>마지막 확인 {lastVerified.replaceAll("-", ".")}</time>
      </p>
    </header>
  );
}
