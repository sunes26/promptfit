// 미디어 수집이 읽는 보고서의 최소 모양. 새 형식(shortlist)과 옛 형식(top)을 모두 받는다.
import { z } from "zod";
import { candidateSchema, type Candidate } from "../types";

const rowSchema = z.object({ rank: z.number().int().positive(), candidate: candidateSchema });

export const mediaReportSchema = z.object({
  weekKey: z.string().regex(/^\d{4}-W\d{2}$/),
  shortlist: z.array(rowSchema).optional(),
  top: z.array(rowSchema).optional(),
});

export interface MediaRow {
  readonly rank: number;
  readonly candidate: Candidate;
}

export interface MediaReportInput {
  readonly weekKey: string;
  readonly shortlist?: readonly MediaRow[];
  readonly top?: readonly MediaRow[];
}

/** shortlist가 있으면 그것, 없으면 옛 보고서의 top. */
export function reportRows(report: MediaReportInput): readonly MediaRow[] {
  return report.shortlist ?? report.top ?? [];
}
