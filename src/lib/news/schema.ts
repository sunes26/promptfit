import { z } from "@/lib/zod";

const httpsUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), { message: "https URL만 허용합니다." });
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const newsMediaSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("neural-graph"), label: z.string(), badge: z.string() }),
  z.object({ type: z.literal("benchmark-chart"), label: z.string(), badge: z.string() }),
  z.object({ type: z.literal("mcp-diagram"), label: z.string(), badge: z.string() }),
  z.object({ type: z.literal("video"), caption: z.string(), url: httpsUrl, duration: z.string().optional() }),
  z.object({ type: z.literal("text"), label: z.string(), note: z.string() }),
  z.object({
    type: z.literal("image"),
    /** public 기준 경로 (예: /images/news/2026-12-1w/item-1.png) */
    src: z.string().regex(/^\/images\/news\//),
    alt: z.string(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    /** 출처 표기(매체명)와 기사 링크 */
    credit: z.string(),
    creditUrl: httpsUrl,
  }),
]);
export type NewsMedia = z.infer<typeof newsMediaSchema>;

export const NEWS_CATEGORIES = ["new-tech", "product", "tool", "tip", "case", "industry", "society"] as const;
export const newsCategorySchema = z.enum(NEWS_CATEGORIES);
export type NewsCategory = z.infer<typeof newsCategorySchema>;

export const newsItemSchema = z.object({
  id: z.number().int().min(1).max(99),
  media: newsMediaSchema,
  readTime: z.string(),
  source: z.string(),
  sourceUrl: httpsUrl,
  title: z.string(),
  subtitle: z.string(),
  bullets: z.tuple([z.string(), z.string(), z.string()]),
  body: z.array(z.string()).min(1),
  /** 편성 분류(선택). 발행 검사에서 주간 구성 비율을 확인할 때 쓴다. */
  category: newsCategorySchema.optional(),
  /** 그 주에 처음 공개된 신기술·신기능 소식 여부(선택). */
  isNewTech: z.boolean().optional(),
  /** 소식의 주체 회사·기관(선택). */
  company: z.string().optional(),
  /** 선정 사유(선택, 내부 기록용). 독자 화면에는 노출하지 않는다. */
  selectionReason: z.string().optional(),
});
export type NewsItem = z.infer<typeof newsItemSchema>;

export const newsWeekSchema = z.object({
  slug: z.string().regex(/^\d{4}-\d{2}-\dw$/),
  label: z.string(),
  shortLabel: z.string(),
  publishedAt: z.string(),
  period: z.object({ start: isoDate, end: isoDate }),
  title: z.string(),
  description: z.string(),
  readMinutes: z.number().int().positive(),
  featuredItemId: z.number().int(),
  headlineItemIds: z.array(z.number().int()).min(1).max(3),
  items: z.array(newsItemSchema).min(1),
});
export type NewsWeek = z.infer<typeof newsWeekSchema>;
