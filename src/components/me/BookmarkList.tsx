"use client";

import Link from "next/link";
import { BookOpen, Bookmark, FileText, GraduationCap, Heart, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import { progressStore, type BookmarkItem } from "@/lib/progress";
import { formatDate } from "./format";

interface TypeMeta {
  label: string;
  icon: LucideIcon;
  tile: string;
}

const TYPE_META: Record<BookmarkItem["type"], TypeMeta> = {
  lesson: { label: "강의", icon: GraduationCap, tile: "bg-accent-weak text-accent-strong" },
  guide: { label: "가이드", icon: BookOpen, tile: "bg-bg-mint text-teal-strong" },
  prompt: { label: "템플릿", icon: FileText, tile: "bg-bg-lavender text-tool-etc" },
};

function EmptyBookmarks() {
  return (
    <div className="flex flex-col items-start gap-2 rounded-card bg-bg-surface px-6 py-7">
      <span className="grid size-11 place-items-center rounded-button bg-bg-card text-accent shadow-card">
        <Bookmark aria-hidden="true" strokeWidth={1.75} className="size-5" />
      </span>
      <p className="mt-1 text-body font-bold text-text-primary">저장한 북마크가 없어요</p>
      <p className="text-body-sm text-text-secondary">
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
  );
}

interface BookmarkCardProps {
  item: BookmarkItem;
  onRemove: (item: BookmarkItem) => void;
}

function BookmarkCard({ item, onRemove }: BookmarkCardProps) {
  const meta = TYPE_META[item.type];
  const Icon = meta.icon;
  return (
    <li className="flex items-center gap-3.5 rounded-card border border-border-default bg-bg-card p-3.5 md:gap-4 md:rounded-[18px] md:p-5">
      <span className={`grid h-[52px] w-16 shrink-0 place-items-center rounded-control md:h-[72px] md:w-24 md:rounded-button ${meta.tile}`}>
        <Icon aria-hidden="true" strokeWidth={1.75} className="size-6 md:size-7" />
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={item.href}
          className="inline-flex min-h-11 items-center text-body-sm font-bold leading-snug text-text-primary hover:underline md:text-h4"
        >
          {item.title}
        </Link>
        <p className="flex flex-wrap items-center gap-x-2 text-label">
          <span className="font-bold text-teal-strong">{meta.label}</span>
          <span className="text-text-secondary">{formatDate(item.at)} 저장</span>
        </p>
      </div>
      <button
        type="button"
        onClick={() => onRemove(item)}
        aria-label={`${item.title} 북마크 해제`}
        className="grid size-11 shrink-0 place-items-center rounded-full text-error transition-colors hover:bg-error-weak"
      >
        <Heart aria-hidden="true" fill="currentColor" strokeWidth={0} className="size-5" />
      </button>
    </li>
  );
}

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
        <EmptyBookmarks />
      ) : (
        <ul className="grid gap-2.5 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {items.map((item) => (
            <BookmarkCard key={`${item.type}:${item.id}`} item={item} onRemove={remove} />
          ))}
        </ul>
      )}
    </div>
  );
}
