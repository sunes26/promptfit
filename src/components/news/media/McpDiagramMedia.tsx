import { MediaBadge, MediaFrame, MediaPill } from "./MediaFrame";
import {
  MCP_BOX_LABELS,
  MCP_CENTERS,
  MCP_COLORS,
  MEDIA_BASE,
  MEDIA_GRADIENTS,
  describeMedia,
  pct,
  type NewsMediaSize,
} from "./mediaTheme";
import type { NewsMedia } from "@/lib/news/schema";

type McpMedia = Extract<NewsMedia, { type: "mcp-diagram" }>;
type BoxKey = keyof typeof MCP_CENTERS;

const BOX_ORDER: readonly BoxKey[] = ["ai", "hub", "notion", "slack"];
const ELBOW_X = 237.28;

function linkPath(to: { x: number; y: number }): string {
  const { hub } = MCP_CENTERS;
  return `M${hub.x} ${hub.y} L${ELBOW_X} ${to.y} H${to.x}`;
}

export function McpDiagramMedia({ media, size, className }: { media: McpMedia; size: NewsMediaSize; className?: string }) {
  const { width, height } = MEDIA_BASE;
  const hero = size === "hero";
  return (
    <MediaFrame
      size={size}
      mediaType={media.type}
      ariaLabel={describeMedia(media)}
      background={MEDIA_GRADIENTS.mcp}
      className={className}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
      >
        <g fill="none" stroke={MCP_COLORS.stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
          <path d={`M${MCP_CENTERS.ai.x} ${MCP_CENTERS.ai.y} H${MCP_CENTERS.hub.x}`} vectorEffect="non-scaling-stroke" />
          <path d={linkPath(MCP_CENTERS.notion)} vectorEffect="non-scaling-stroke" />
          <path d={linkPath(MCP_CENTERS.slack)} vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {BOX_ORDER.map((key) => {
        const isHub = key === "hub";
        return (
          <span
            key={key}
            aria-hidden="true"
            className={`absolute flex items-center justify-center whitespace-nowrap rounded-[10px] font-bold ${
              hero ? "h-[40px] w-[78px] text-[0.8125rem] sm:w-[88px] sm:text-sm" : "h-[34px] w-[67px] text-xs"
            } ${isHub ? "bg-teal-strong text-white" : "border border-solid bg-white text-text-primary"}`}
            style={{
              left: pct(MCP_CENTERS[key].x, width),
              top: pct(MCP_CENTERS[key].y, height),
              transform: "translate(-50%, -50%)",
              borderColor: isHub ? undefined : MCP_COLORS.boxBorder,
            }}
          >
            {MCP_BOX_LABELS[key]}
          </span>
        );
      })}
      <MediaPill size={size} className="text-teal-strong">
        {media.label}
      </MediaPill>
      <MediaBadge size={size} className="text-teal-strong">
        {media.badge}
      </MediaBadge>
    </MediaFrame>
  );
}
