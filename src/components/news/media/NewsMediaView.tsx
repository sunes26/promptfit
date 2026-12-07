import type { NewsMedia } from "@/lib/news/schema";
import { BenchmarkChartMedia } from "./BenchmarkChartMedia";
import { McpDiagramMedia } from "./McpDiagramMedia";
import { NeuralGraphMedia } from "./NeuralGraphMedia";
import { TextNoteMedia } from "./TextNoteMedia";
import { VideoMedia } from "./VideoMedia";
import type { NewsMediaSize } from "./mediaTheme";

export type { NewsMediaSize } from "./mediaTheme";

interface NewsMediaViewProps {
  media: NewsMedia;
  /** card = 높이 176px, hero = 높이 288px(모바일 220px) */
  size: NewsMediaSize;
  className?: string;
}

/** 최신소식 미디어 5종(CSS/SVG). 상호작용 없는 서버 컴포넌트. */
export function NewsMediaView({ media, size, className }: NewsMediaViewProps) {
  switch (media.type) {
    case "neural-graph":
      return <NeuralGraphMedia media={media} size={size} className={className} />;
    case "benchmark-chart":
      return <BenchmarkChartMedia media={media} size={size} className={className} />;
    case "mcp-diagram":
      return <McpDiagramMedia media={media} size={size} className={className} />;
    case "video":
      return <VideoMedia media={media} size={size} className={className} />;
    case "text":
      return <TextNoteMedia media={media} size={size} className={className} />;
  }
}
