import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import type { Candidate, Collector, CollectorDeps, CollectorResult, Period } from "../types";
import { detectLanguage } from "./lang";
import { buildCandidate, errorMessage, parseDate, stripHtml } from "./shared";

export const DEFAULT_MANUAL_DIR = fileURLToPath(new URL("../manual/", import.meta.url));

const itemSchema = z.object({
  url: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().optional(),
  author: z.string().optional(),
  publishedAt: z.string().optional(),
  note: z.string().optional(),
  tier: z.number().int().min(1).max(3).optional(),
  language: z.string().optional(),
  company: z.string().min(1).optional(),
  /** 에디터 중요 표시: 이미지가 없어도 후보 목록에 남는다 */
  important: z.boolean().optional(),
  importantReason: z.string().min(1).optional(),
  /** 에디터가 찾아 넣은 이미지(https만) */
  imageUrl: z
    .url()
    .refine((u) => u.toLowerCase().startsWith("https://"), "https만 허용")
    .optional(),
  imageSource: z.string().min(1).optional(),
});
const fileSchema = z.union([z.array(z.unknown()), z.object({ items: z.array(z.unknown()) })]);

/** 에디터가 넣은 JSON 파일을 후보로 바꾼다. 기간 필터는 적용하지 않는다(에디터 판단 존중). */
export function createManualCollector(dir: string = DEFAULT_MANUAL_DIR): Collector {
  return {
    name: "manual",
    async collect(period: Period, deps: CollectorDeps): Promise<CollectorResult> {
      const warnings: string[] = [];
      const candidates: Candidate[] = [];
      if (!existsSync(dir)) return { collector: "manual", candidates, warnings };

      const now = deps.now();
      const defaultDate = now.getTime() >= period.start.getTime() && now.getTime() <= period.end.getTime() ? now : period.end;
      let files: string[];
      try {
        files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".json")).sort();
      } catch (e) {
        return { collector: "manual", candidates, warnings: [`manual 폴더를 읽지 못함: ${errorMessage(e)}`] };
      }

      for (const file of files) {
        let parsed: z.infer<typeof fileSchema>;
        try {
          parsed = fileSchema.parse(JSON.parse(readFileSync(join(dir, file), "utf8")));
        } catch (e) {
          warnings.push(`manual ${file} 건너뜀: ${errorMessage(e)}`);
          continue;
        }
        const list = Array.isArray(parsed) ? parsed : parsed.items;
        list.forEach((raw, i) => {
          const item = itemSchema.safeParse(raw);
          if (!item.success) {
            warnings.push(`manual ${file}[${i}] 건너뜀: ${item.error.issues[0]?.path.join(".") ?? ""} ${item.error.issues[0]?.message ?? "형식 오류"}`);
            return;
          }
          const m = item.data;
          const date = m.publishedAt ? parseDate(m.publishedAt) : defaultDate;
          if (!date) {
            warnings.push(`manual ${file}[${i}] 건너뜀: publishedAt 해석 불가`);
            return;
          }
          const built = buildCandidate({
            source: "manual",
            kind: "manual",
            tier: m.tier ?? 1,
            url: m.url.trim(),
            title: m.title.trim(),
            summaryRaw: stripHtml(m.summary ?? m.note ?? ""),
            author: m.author ?? null,
            publishedAt: date.toISOString(),
            collectedAt: now.toISOString(),
            metrics: {},
            language: m.language ?? detectLanguage(`${m.title} ${m.summary ?? ""}`, "und"),
            company: m.company ?? null,
            ...(m.important !== undefined ? { important: m.important } : {}),
            ...(m.importantReason ? { importantReason: m.importantReason } : {}),
            ...(m.imageUrl ? { imageUrl: m.imageUrl } : {}),
            ...(m.imageSource ? { imageSource: m.imageSource } : {}),
          });
          if (built.ok) candidates.push(built.candidate);
          else warnings.push(`manual ${file}[${i}] 건너뜀: ${built.reason}`);
        });
      }
      deps.log.info(`manual: ${candidates.length}건`);
      return { collector: "manual", candidates, warnings };
    },
  };
}

export const manualCollector: Collector = createManualCollector();
