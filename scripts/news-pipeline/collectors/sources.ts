import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { SOURCE_KINDS } from "../types";
import { errorMessage } from "./shared";

export const sourceSchema = z.object({
  name: z.string().min(1),
  url: z.url(),
  tier: z.number().int().min(1).max(3),
  kind: z.enum(SOURCE_KINDS),
  language: z.string().min(1).default("en"),
  enabled: z.boolean(),
  company: z.string().min(1).optional(),
  note: z.string().optional(),
});
export type Source = z.infer<typeof sourceSchema>;

const fileSchema = z.object({ version: z.literal(1), sources: z.array(z.unknown()) });

export const DEFAULT_SOURCES_PATH = fileURLToPath(new URL("../sources.json", import.meta.url));

export interface LoadedSources {
  readonly sources: readonly Source[];
  readonly warnings: readonly string[];
}

/** sources.json을 읽는다. 잘못된 소스 항목만 건너뛰고 경고로 남긴다. */
export function loadSources(path: string = DEFAULT_SOURCES_PATH): LoadedSources {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    return { sources: [], warnings: [`sources.json을 읽지 못함: ${errorMessage(e)}`] };
  }
  const file = fileSchema.safeParse(raw);
  if (!file.success) return { sources: [], warnings: ["sources.json 형식이 올바르지 않음(version 1, sources 배열 필요)"] };
  const sources: Source[] = [];
  const warnings: string[] = [];
  file.data.sources.forEach((entry, i) => {
    const r = sourceSchema.safeParse(entry);
    if (r.success) sources.push(r.data);
    else warnings.push(`sources.json[${i}] 건너뜀: ${r.error.issues[0]?.message ?? "형식 오류"}`);
  });
  return { sources, warnings };
}
