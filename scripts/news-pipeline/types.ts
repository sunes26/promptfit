// 뉴스 수집 파이프라인 공통 계약. 수집기·정규화·CLI가 모두 이 파일만 공유한다.
import { z } from "zod";

export const SOURCE_KINDS = ["official", "video", "code", "community", "manual"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

export interface Period {
  /** 기간 시작(포함). 토 00:00 KST */
  readonly start: Date;
  /** 기간 끝(포함). 금 23:59:59.999 KST */
  readonly end: Date;
  /** 예: "2026-W49" (ISO 주차 기준, 기간 시작 토요일이 속한 주가 아니라 종료 금요일이 속한 ISO 주) */
  readonly weekKey: string;
}

export interface CandidateMetrics {
  readonly stars?: number;
  readonly points?: number;
  readonly comments?: number;
  readonly views?: number;
  readonly likes?: number;
}

export const candidateSchema = z.object({
  source: z.string().min(1), // 수집기 안의 소스 이름 (예: "OpenAI Blog", "hackernews")
  kind: z.enum(SOURCE_KINDS),
  tier: z.number().int().min(1).max(3), // 1 공식·대형, 3 개인·홍보
  url: z.url(),
  title: z.string().min(1),
  summaryRaw: z.string(),
  author: z.string().nullable(),
  publishedAt: z.string(), // ISO 8601
  collectedAt: z.string(), // ISO 8601
  metrics: z.object({
    stars: z.number().optional(),
    points: z.number().optional(),
    comments: z.number().optional(),
    views: z.number().optional(),
    likes: z.number().optional(),
  }),
  language: z.string(), // "en" | "ko" | "und"
});
export type Candidate = z.infer<typeof candidateSchema>;

export interface FetchOptions {
  readonly headers?: Readonly<Record<string, string>>;
}

/** 수집기가 네트워크에 접근하는 유일한 통로. 테스트에서는 픽스처를 돌려주는 가짜로 바꾼다. */
export interface HttpClient {
  getText(url: string, opts?: FetchOptions): Promise<string>;
  getJson(url: string, opts?: FetchOptions): Promise<unknown>;
}

export interface CollectorDeps {
  readonly http: HttpClient;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly now: () => Date;
  readonly log: Logger;
}

export interface Logger {
  info(msg: string): void;
  warn(msg: string): void;
  error(msg: string): void;
}

export interface CollectorResult {
  readonly collector: string;
  readonly candidates: readonly Candidate[];
  /** 키 없음·비활성 등으로 건너뛴 사유. 있으면 candidates는 비어 있다. */
  readonly skipped?: string;
  /** 일부 소스 실패 등 비치명 경고 */
  readonly warnings: readonly string[];
}

export interface Collector {
  readonly name: string;
  /** 절대 throw하지 않는 것이 이상적이나, throw해도 러너가 격리한다. */
  collect(period: Period, deps: CollectorDeps): Promise<CollectorResult>;
}
