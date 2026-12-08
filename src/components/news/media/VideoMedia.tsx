import { MediaFrame } from "./MediaFrame";
import { MEDIA_GRADIENTS, VIDEO_CONSTANTS, describeMedia, type NewsMediaSize } from "./mediaTheme";
import type { NewsMedia } from "@/lib/news/schema";

type VideoMediaData = Extract<NewsMedia, { type: "video" }>;

export function VideoMedia({ media, size, className }: { media: VideoMediaData; size: NewsMediaSize; className?: string }) {
  const hero = size === "hero";
  return (
    <MediaFrame
      size={size}
      mediaType={media.type}
      ariaLabel={describeMedia(media)}
      background={MEDIA_GRADIENTS.video}
      className={className}
    >
      <span
        className={`absolute left-[14px] top-[14px] flex items-center gap-[6px] whitespace-nowrap rounded-full bg-black/40 px-[10px] py-[4px] font-bold leading-[1.2] tracking-[0.06em] text-white ${
          hero ? "text-[0.6875rem]" : "text-[0.625rem]"
        }`}
      >
        <span aria-hidden="true" className="size-[6px] rounded-full" style={{ backgroundColor: VIDEO_CONSTANTS.dot }} />
        {VIDEO_CONSTANTS.badge}
      </span>
      {media.duration ? (
        <span className={`absolute right-3 top-[18px] font-bold leading-[1.2] text-white ${hero ? "text-xs" : "text-[0.6875rem]"}`}>
          {media.duration}
        </span>
      ) : null}
      <div className="absolute left-1/2 top-[45.5%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
        <span
          aria-hidden="true"
          className={`flex items-center justify-center rounded-full bg-white ${hero ? "size-[72px]" : "size-[56px]"}`}
        >
          <svg viewBox="0 0 17 20" className={hero ? "ml-1 h-[26px] w-[22px]" : "ml-[3px] h-5 w-[17px]"} fill="none">
            <path d="M0.5 0.87 L16.5 10 L0.5 19.13 Z" className="fill-accent" stroke="currentColor" strokeWidth="0" />
          </svg>
        </span>
        <span
          className={`mt-2 whitespace-nowrap font-medium text-white/85 ${hero ? "text-sm" : "text-xs"}`}
        >
          {media.caption}
        </span>
      </div>
      <span aria-hidden="true" className="absolute bottom-[14px] left-4 right-[14px] h-1 rounded-[2px] bg-white/20">
        <span
          className="absolute inset-y-0 left-0 rounded-[2px] bg-accent"
          style={{ width: `${VIDEO_CONSTANTS.progress * 100}%` }}
        />
      </span>
    </MediaFrame>
  );
}
