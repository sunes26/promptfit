import { z } from "zod";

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
]);
export type NewsMedia = z.infer<typeof newsMediaSchema>;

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
