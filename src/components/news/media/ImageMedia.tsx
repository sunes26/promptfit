import Image from "next/image";
import { MediaFrame } from "./MediaFrame";
import { describeMedia, type NewsMediaSize } from "./mediaTheme";
import type { NewsMedia } from "@/lib/news/schema";

type ImageMediaData = Extract<NewsMedia, { type: "image" }>;

/** 원문에서 가져온 대표 이미지. 하단에 출처를 항상 표기한다(링크는 부모 카드와 겹치지 않게 텍스트만). */
export function ImageMedia({
  media,
  size,
  className,
  priority = false,
}: {
  media: ImageMediaData;
  size: NewsMediaSize;
  className?: string;
  /** true면 첫 화면 LCP 후보로 보고 eager + fetchPriority high(Next 16: priority prop 대신 loading/fetchPriority 사용). */
  priority?: boolean;
}) {
  // 상세 페이지 첫 화면의 큰 이미지(hero)와 priority 지정 카드는 LCP 후보라 즉시·높은 우선순위로, 나머지 카드는 lazy 기본값을 유지한다.
  const isHero = size === "hero";
  const isEager = isHero || priority;
  return (
    <MediaFrame size={size} mediaType={media.type} ariaLabel={describeMedia(media)} className={className}>
      <Image
        src={media.src}
        alt=""
        width={media.width}
        height={media.height}
        sizes={isHero ? "(min-width: 768px) 720px, 100vw" : "(min-width: 768px) 360px, 100vw"}
        {...(isEager ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
        className="absolute inset-0 size-full object-cover"
      />
      <span
        className={`absolute bottom-2 right-2 rounded-full bg-black/55 px-[10px] py-[3px] font-medium leading-[1.2] text-white ${
          size === "hero" ? "text-xs" : "text-[0.625rem]"
        }`}
      >
        출처: {media.credit}
      </span>
    </MediaFrame>
  );
}
