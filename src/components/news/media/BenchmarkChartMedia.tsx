import { MediaBadge, MediaFrame, MediaPill } from "./MediaFrame";
import {
  BENCHMARK_BARS,
  BENCHMARK_BAR_WIDTH,
  BENCHMARK_BASELINE,
  MEDIA_BASE,
  MEDIA_GRADIENTS,
  describeMedia,
  pct,
  type NewsMediaSize,
} from "./mediaTheme";
import type { NewsMedia } from "@/lib/news/schema";

type BenchmarkMedia = Extract<NewsMedia, { type: "benchmark-chart" }>;

export function BenchmarkChartMedia({ media, size, className }: { media: BenchmarkMedia; size: NewsMediaSize; className?: string }) {
  const { width, height } = MEDIA_BASE;
  return (
    <MediaFrame
      size={size}
      mediaType={media.type}
      ariaLabel={describeMedia(media)}
      background={MEDIA_GRADIENTS.benchmark}
      className={className}
    >
      {BENCHMARK_BARS.map((bar) => (
        <span
          key={bar.x}
          aria-hidden="true"
          className="absolute rounded-[6px]"
          style={{
            left: pct(bar.x, width),
            top: pct(bar.y, height),
            width: pct(BENCHMARK_BAR_WIDTH, width),
            height: pct(bar.h, height),
            backgroundColor: bar.color,
          }}
        />
      ))}
      <span
        aria-hidden="true"
        className="absolute"
        style={{
          left: pct(BENCHMARK_BASELINE.x, width),
          top: pct(BENCHMARK_BASELINE.y, height),
          width: pct(BENCHMARK_BASELINE.w, width),
          height: BENCHMARK_BASELINE.h,
          backgroundColor: BENCHMARK_BASELINE.color,
        }}
      />
      <MediaPill size={size} className="text-accent">
        {media.label}
      </MediaPill>
      <MediaBadge size={size} className="text-accent-strong">
        {media.badge}
      </MediaBadge>
    </MediaFrame>
  );
}
