"use client";

import { Bookmark } from "lucide-react";
import { useHydrated, useProgress, progressStore, type BookmarkItem } from "@/lib/progress";
import { cn } from "@/components/ui/cn";
import { useToast } from "@/components/ui/Toast";

export const BOOKMARK_SAVED_MESSAGE = "북마크에 저장했어요 · 마이페이지에서 볼 수 있어요";
export const BOOKMARK_REMOVED_MESSAGE = "북마크에서 뺐어요";

export interface BookmarkButtonProps {
  type: BookmarkItem["type"];
  id: string;
  href: string;
  title: string;
  size?: "sm" | "md";
  /** 아이콘만 보이는 정사각 버튼(이름은 화면 읽기 프로그램에만 읽힌다) */
  iconOnly?: boolean;
  className?: string;
}

const SIZE: Record<NonNullable<BookmarkButtonProps["size"]>, string> = {
  sm: "px-3 text-caption",
  md: "px-4 text-body-sm",
};

export function BookmarkButton({ type, id, href, title, size = "md", iconOnly = false, className }: BookmarkButtonProps) {
  const toast = useToast();
  const { bookmarks } = useProgress();
  const hydrated = useHydrated();
  // 하이드레이션 전에는 항상 "저장" 상태로 그려 서버 HTML과 맞춘다.
  const pressed = hydrated && bookmarks.some((b) => b.type === type && b.id === id);

  function onClick(): void {
    const saved = progressStore.toggleBookmark({ type, id, href, title });
    toast.show(saved ? BOOKMARK_SAVED_MESSAGE : BOOKMARK_REMOVED_MESSAGE);
  }

  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border font-semibold",
        pressed
          ? "border-accent bg-accent-weak text-accent-strong"
          : "border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface",
        // "저장" / "저장됨" 폭 차이로 주변이 밀리지 않게 최소 너비를 고정한다.
        iconOnly ? "size-11 shrink-0" : ["min-w-[6.5rem]", SIZE[size]],
        className,
      )}
    >
      <Bookmark aria-hidden="true" strokeWidth={1.75} className={cn("size-4 shrink-0", pressed && "fill-current")} />
      <span className={cn(iconOnly && "sr-only")}>{pressed ? "저장됨" : "저장"}</span>
      <span className="sr-only"> {title}</span>
    </button>
  );
}
