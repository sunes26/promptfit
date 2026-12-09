import type { NewsMedia } from "@/lib/news/schema";

/**
 * 최신소식 미디어 5종의 Figma 값(노드 68:40 · 68:84 · 68:123 · 68:168 · 68:245).
 * globals.css 토큰에 있는 색(accent, teal-strong, lavender-strong 등)은 클래스로 쓰고,
 * 토큰에 없는 값만 여기에 둔다.
 */
export type NewsMediaSize = "card" | "hero";

/** 카드 기준 좌표계(334 x 176). 위치는 이 크기의 비율로 놓아 hero에서도 같은 구도를 유지한다. */
export const MEDIA_BASE = { width: 334, height: 176 } as const;

export const MEDIA_GRADIENTS = {
  neural: "linear-gradient(152.2deg, #eeeafd 0%, #dde9ff 100%)",
  video: "linear-gradient(152.2deg, #16203a 0%, #1f2a4d 100%)",
  mcp: "linear-gradient(152.2deg, #eaf6f5 0%, #cfebe7 100%)",
  benchmark: "linear-gradient(152.2deg, #eaf2ff 0%, #d7e5ff 100%)",
} as const;

export const NEURAL_COLORS = {
  link: "#9c8ce8",
  nodeDeep: "#5b4bc4",
  nodeBlue: "#2f6bf2",
  nodeSoft: "#7a63e0",
} as const;

export interface NeuralNode {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly color: string;
}

export const NEURAL_NODES: readonly NeuralNode[] = [
  { cx: 67.2, cy: 96.8, r: 9, color: NEURAL_COLORS.nodeDeep },
  { cx: 127.68, cy: 59.84, r: 9, color: NEURAL_COLORS.nodeBlue },
  { cx: 174.72, cy: 116.16, r: 11, color: NEURAL_COLORS.nodeSoft },
  { cx: 228.48, cy: 70.4, r: 9, color: NEURAL_COLORS.nodeBlue },
  { cx: 282.24, cy: 109.12, r: 9, color: NEURAL_COLORS.nodeDeep },
];

/** 노드 인덱스 쌍(Figma Link 1~6) */
export const NEURAL_LINKS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [1, 3],
  [2, 3],
  [3, 4],
  [2, 4],
];

export const BENCHMARK_BARS = [
  { x: 58, y: 124.32, h: 29.68, color: "#cbd3e3" },
  { x: 118, y: 109.48, h: 44.52, color: "#a9c5ff" },
  { x: 178, y: 92.52, h: 61.48, color: "#2f6bf2" },
  { x: 238, y: 73.44, h: 80.56, color: "#1f55d6" },
] as const;
export const BENCHMARK_BAR_WIDTH = 40;
export const BENCHMARK_BASELINE = { x: 46, y: 154, w: 244, h: 1.5, color: "#9db4e0" } as const;

export const MCP_COLORS = { stroke: "#097668", boxBorder: "#bfe0db" } as const;
/** 박스 중심 좌표(카드 기준) */
export const MCP_CENTERS = {
  ai: { x: 57.02, y: 96 },
  hub: { x: 167.9, y: 96 },
  notion: { x: 278.78, y: 65.4 },
  slack: { x: 278.78, y: 126.6 },
} as const;
export const MCP_BOX_LABELS = { ai: "AI 모델", hub: "연동 허브", notion: "Notion", slack: "Slack" } as const;

export const VIDEO_CONSTANTS = {
  badge: "VIDEO DEMO",
  dot: "#ff4d4f",
  /** 진행바 채움 비율(121.6 / 304) */
  progress: 0.4,
} as const;

export const TEXT_QUOTE_MARK = "“";

export function describeMedia(media: NewsMedia): string {
  switch (media.type) {
    case "neural-graph":
      return `${media.label}, 연결 그래프 이미지, ${media.badge}`;
    case "benchmark-chart":
      return `${media.label}, 막대 차트 이미지, ${media.badge}`;
    case "mcp-diagram":
      return `${media.label}, AI 모델이 연동 허브를 거쳐 Notion과 Slack으로 이어지는 다이어그램, ${media.badge}`;
    case "video":
      return media.duration ? `비디오 데모, 길이 ${media.duration}` : "비디오 데모";
    case "text":
      return `${media.label}: ${media.note}`;
    case "image":
      return `${media.alt} (출처: ${media.credit})`;
  }
}

export const pct = (value: number, total: number): string => `${(value / total) * 100}%`;
