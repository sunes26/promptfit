import { Bookmark } from "lucide-react";
import { cn } from "@/components/ui/cn";

export interface NewsBookmarkButtonProps {
  pressed: boolean;
  title: string;
  onToggle: () => void;
}

/** 북마크 상태는 부모(클라이언트 로컬 state)가 쥔다. 저장소에 쓰지 않는다. */
export function NewsBookmarkButton({ pressed, title, onToggle }: NewsBookmarkButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={`${pressed ? "북마크 해제" : "북마크 추가"}: ${title}`}
      onClick={onToggle}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-control transition-colors hover:bg-bg-surface",
        pressed ? "text-accent" : "text-text-tertiary",
      )}
    >
      <Bookmark aria-hidden="true" strokeWidth={1.75} className={cn("size-5", pressed && "fill-current")} />
    </button>
  );
}
