import { MediaBadge, MediaFrame, MediaPill } from "./MediaFrame";
import {
  MEDIA_BASE,
  MEDIA_GRADIENTS,
  NEURAL_COLORS,
  NEURAL_LINKS,
  NEURAL_NODES,
  describeMedia,
  pct,
  type NewsMediaSize,
} from "./mediaTheme";
import type { NewsMedia } from "@/lib/news/schema";

type NeuralMedia = Extract<NewsMedia, { type: "neural-graph" }>;

export function NeuralGraphMedia({ media, size, className }: { media: NeuralMedia; size: NewsMediaSize; className?: string }) {
  const { width, height } = MEDIA_BASE;
  const nodeScale = size === "hero" ? 1.35 : 1;
  return (
    <MediaFrame
      size={size}
      mediaType={media.type}
      ariaLabel={describeMedia(media)}
      background={MEDIA_GRADIENTS.neural}
      className={className}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
      >
        {NEURAL_LINKS.map(([from, to]) => (
          <line
            key={`${from}-${to}`}
            x1={NEURAL_NODES[from].cx}
            y1={NEURAL_NODES[from].cy}
            x2={NEURAL_NODES[to].cx}
            y2={NEURAL_NODES[to].cy}
            stroke={NEURAL_COLORS.link}
            strokeWidth={1.6}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {NEURAL_NODES.map((node, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute rounded-full border-2 border-white"
          style={{
            left: pct(node.cx, width),
            top: pct(node.cy, height),
            width: node.r * 2 * nodeScale,
            height: node.r * 2 * nodeScale,
            backgroundColor: node.color,
            transform: "translate(-50%, -50%)",
          }}
        />
      ))}
      <MediaPill size={size} className="text-lavender-strong">
        {media.label}
      </MediaPill>
      <MediaBadge size={size} className="text-lavender-strong">
        {media.badge}
      </MediaBadge>
    </MediaFrame>
  );
}
