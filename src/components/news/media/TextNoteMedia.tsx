import { MediaFrame } from "./MediaFrame";
import { TEXT_QUOTE_MARK, describeMedia, type NewsMediaSize } from "./mediaTheme";
import type { NewsMedia } from "@/lib/news/schema";

type TextMedia = Extract<NewsMedia, { type: "text" }>;

export function TextNoteMedia({ media, size, className }: { media: TextMedia; size: NewsMediaSize; className?: string }) {
  const hero = size === "hero";
  return (
    <MediaFrame
      size={size}
      mediaType={media.type}
      ariaLabel={describeMedia(media)}
      className={`bg-accent-weak${className ? ` ${className}` : ""}`}
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-accent" />
      <div className={`absolute inset-x-5 flex flex-col gap-2 ${hero ? "top-6" : "top-[18px]"}`}>
        <p className={`font-bold tracking-[0.02em] text-accent ${hero ? "text-sm" : "text-xs"}`}>
          <span aria-hidden="true">{TEXT_QUOTE_MARK} </span>
          {media.label}
        </p>
        <p className={`font-medium leading-[1.55] text-text-primary ${hero ? "text-base" : "text-[0.8125rem]"}`}>{media.note}</p>
      </div>
    </MediaFrame>
  );
}
