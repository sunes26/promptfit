"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { progressStore, type BookmarkItem } from "@/lib/progress";

const PAGE_LABEL: Record<"lesson" | "guide", string> = {
  lesson: "강의",
  guide: "AI 도구 가이드",
};

export type SavedPage = BookmarkItem & { type: "lesson" | "guide" };

/** 진도 북마크 중 링크만 저장하는 강의·가이드. 템플릿 북마크는 보관함 항목으로 옮겨 가므로 뺀다. */
export function savedPagesOf(bookmarks: readonly BookmarkItem[]): SavedPage[] {
  return bookmarks
    .filter((b): b is SavedPage => b.type === "lesson" || b.type === "guide")
    .sort((a, b) => b.at.localeCompare(a.at));
}

/** 목록 아래 "저장한 페이지 N". 하나도 없으면 그리지 않는다. */
export function SavedPages({ pages }: { pages: readonly SavedPage[] }) {
  if (pages.length === 0) return null;
  return (
    <section aria-labelledby="vault-saved-pages" className="mt-4 md:mt-8">
      <h2 id="vault-saved-pages" className="text-h3 font-bold text-text-primary md:text-h2">
        저장한 페이지<span className="ml-2 text-accent">{pages.length}</span>
      </h2>
      <p className="mt-1 text-body-sm text-text-secondary">
        강의·가이드는 링크만 저장돼요. 강의 안의 프롬프트 예시는 [저장]을 누르면 위 목록으로 와요.
      </p>
      <ul className="mt-4 grid gap-3 md:mt-5 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {pages.map((page) => (
          <li
            key={`${page.type}:${page.id}`}
            className="relative flex min-w-0 flex-col gap-2 rounded-card border border-border-default bg-bg-card p-5 transition-colors focus-within:border-accent hover:border-border-strong"
          >
            <button
              type="button"
              onClick={() =>
                progressStore.toggleBookmark({ type: page.type, id: page.id, href: page.href, title: page.title })
              }
              aria-label={`${page.title} 저장 해제`}
              className="absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-control text-accent hover:bg-accent-weak"
            >
              <Bookmark aria-hidden="true" fill="currentColor" strokeWidth={1.75} className="size-[18px]" />
            </button>
            <h3 className="min-w-0 break-words pr-10 text-h4 font-bold text-text-primary">
              <Link
                href={page.href}
                className="after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-accent"
              >
                {page.title}
              </Link>
            </h3>
            <p className="text-label text-text-secondary">{PAGE_LABEL[page.type]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
