import type { CSSProperties, ReactNode } from "react";
import type { NewsMediaSize } from "./mediaTheme";

const SIZE_CLASS: Record<NewsMediaSize, string> = {
  card: "h-[176px]",
  hero: "h-[220px] sm:h-[288px]",
};

interface MediaFrameProps {
  size: NewsMediaSize;
  mediaType: string;
  ariaLabel: string;
  background?: string;
  className?: string;
  children: ReactNode;
}

/** 모든 미디어의 바깥 틀: 둥근 모서리 16, 폭 100%, size별 높이. 요약 라벨은 role="img"에 둔다. */
export function MediaFrame({ size, mediaType, ariaLabel, background, className, children }: MediaFrameProps) {
  const style: CSSProperties | undefined = background ? { backgroundImage: background } : undefined;
  return (
    <div
      role="img"
      aria-label={ariaLabel}
      data-news-media={mediaType}
      data-size={size}
      style={style}
      className={`relative w-full overflow-hidden rounded-[16px] ${SIZE_CLASS[size]}${className ? ` ${className}` : ""}`}
    >
      {children}
    </div>
  );
}

interface TextProps {
  size: NewsMediaSize;
  className?: string;
  children: ReactNode;
}

/** 좌상단 흰 알약 라벨. 글자색은 className(text-*)으로 준다. */
export function MediaPill({ size, className, children }: TextProps) {
  return (
    <span
      className={`absolute left-[14px] top-[14px] whitespace-nowrap rounded-full bg-white px-[10px] py-[4px] font-bold leading-[1.2] ${
        size === "hero" ? "text-xs" : "text-[0.6875rem]"
      }${className ? ` ${className}` : ""}`}
    >
      {children}
    </span>
  );
}

/** 우상단 영문 배지(KEY ISSUE 등) */
export function MediaBadge({ size, className, children }: TextProps) {
  return (
    <span
      className={`absolute right-3 top-[18px] whitespace-nowrap font-bold leading-[1.2] tracking-[0.08em] ${
        size === "hero" ? "text-[0.6875rem]" : "text-[0.625rem]"
      }${className ? ` ${className}` : ""}`}
    >
      {children}
    </span>
  );
}
