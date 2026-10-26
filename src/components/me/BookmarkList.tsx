"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { progressStore, type BookmarkItem } from "@/lib/progress";
import { formatDate } from "./format";

const TYPE_LABEL: Record<BookmarkItem["type"], string> = {
  lesson: "강의",
  guide: "가이드",
  prompt: "템플릿",
};

export interface BookmarkListProps {
  items: readonly BookmarkItem[];
}

export function BookmarkList({ items }: BookmarkListProps) {
  const regionRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");

  function remove(item: BookmarkItem) {
    progressStore.toggleBookmark({ type: item.type, id: item.id, href: item.href, title: item.title });
    setNotice(`${item.title} 북마크를 해제했어요.`);
    // 누른 버튼이 사라지므로 목록 영역으로 포커스를 옮긴다.
    regionRef.current?.focus();
  }

  return (
    <div ref={regionRef} tabIndex={-1} className="outline-none">
      <p role="status" aria-live="polite" className="sr-only">
        {notice}
      </p>
      {items.length === 0 ? (
        <div className="flex min-h-36 flex-col items-start justify-center gap-2 rounded-card border border-border-default bg-bg-surface px-5 py-6">
          <Bookmark aria-hidden="true" strokeWidth={1.75} className="size-6 text-text-tertiary" />
          <p className="text-body-sm font-semibold text-text-primary">저장한 북마크가 없어요</p>
          <p className="text-caption text-text-secondary">
            강의, 가이드, 템플릿에서 저장 버튼을 누르면 여기에 모여요.
          </p>
          <p className="flex flex-wrap gap-x-4 text-body-sm font-semibold">
            <Link href="/guides" className="link inline-flex min-h-11 items-center">
              가이드 둘러보기
            </Link>
            <Link href="/prompts" className="link inline-flex min-h-11 items-center">
              템플릿 둘러보기
            </Link>
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border-default rounded-card border border-border-default bg-bg-card">
          {items.map((item) => (
            <li key={`${item.type}:${item.id}`} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1 py-0.5">
                <p className="flex items-center gap-2 text-label text-text-secondary">
                  <Badge variant="accent">{TYPE_LABEL[item.type]}</Badge>
                  <span>{formatDate(item.at)} 저장</span>
                </p>
                <Link href={item.href} className="mt-1 inline-flex min-h-11 items-center text-body-sm font-medium text-text-primary hover:underline">
                  {item.title}
                </Link>
              </div>
              <button
                type="button"
                onClick={() => remove(item)}
                aria-label={`${item.title} 북마크 해제`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-control px-3 text-caption font-semibold text-text-secondary underline hover:bg-bg-surface"
              >
                해제
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
